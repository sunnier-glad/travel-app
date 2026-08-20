import { Prisma } from "@prisma/client";
import { Router } from "express";
import { prisma } from "../prisma.js";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { HttpError } from "../middleware/error.js";
import {
  changeEmailSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  sendChangeEmailCodeSchema,
  sendRegisterCodeSchema,
  sendResetPasswordCodeSchema
} from "../schemas/auth.js";
import { assertChangeEmailIsAllowed, CHANGE_EMAIL_VERIFICATION_PURPOSE } from "../services/changeEmail.js";
import { buildVerificationExpiry, generateVerificationCode, normalizeVerificationEmail } from "../services/emailVerification.js";
import { sendChangeEmailVerificationEmail, sendPasswordResetEmail, sendVerificationEmail } from "../services/mail.js";
import { hashPassword, verifyPassword } from "../services/password.js";
import { signAuthToken } from "../services/token.js";
import { asyncRoute } from "./helpers.js";

const router = Router();
const REGISTER_VERIFICATION_PURPOSE = "register";
const RESET_PASSWORD_VERIFICATION_PURPOSE = "reset-password";
const REGISTER_CODE_COOLDOWN_MS = 60_000;

function toUserResponse(user: { id: string; email: string; nickname: string; avatar: string; bio: string; birthday: string; hobbies: string }) {
  return {
    id: user.id,
    email: user.email,
    nickname: user.nickname,
    avatar: user.avatar,
    bio: user.bio,
    birthday: user.birthday,
    hobbies: user.hobbies
  };
}

router.post(
  "/register-code",
  asyncRoute(async (req, res) => {
    const input = sendRegisterCodeSchema.parse(req.body);
    const email = normalizeVerificationEmail(input.email);
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      throw new HttpError(409, "该邮箱已注册。");
    }

    const latestCode = await prisma.emailVerificationCode.findFirst({
      where: {
        email,
        purpose: REGISTER_VERIFICATION_PURPOSE
      },
      orderBy: { createdAt: "desc" }
    });

    if (latestCode && Date.now() - latestCode.createdAt.getTime() < REGISTER_CODE_COOLDOWN_MS) {
      throw new HttpError(429, "验证码发送过于频繁，请 1 分钟后再试。");
    }

    const code = generateVerificationCode();
    await prisma.emailVerificationCode.deleteMany({
      where: {
        email,
        purpose: REGISTER_VERIFICATION_PURPOSE,
        usedAt: null
      }
    });

    await prisma.emailVerificationCode.create({
      data: {
        email,
        code,
        purpose: REGISTER_VERIFICATION_PURPOSE,
        expiresAt: buildVerificationExpiry()
      }
    });

    await sendVerificationEmail(email, code);

    res.status(204).send();
  })
);

router.post(
  "/register",
  asyncRoute(async (req, res) => {
    const input = registerSchema.parse(req.body);
    const email = normalizeVerificationEmail(input.email);
    const passwordHash = await hashPassword(input.password);
    const codeRecord = await prisma.emailVerificationCode.findFirst({
      where: {
        email,
        code: input.verificationCode,
        purpose: REGISTER_VERIFICATION_PURPOSE,
        usedAt: null,
        expiresAt: {
          gt: new Date()
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    if (!codeRecord) {
      throw new HttpError(400, "验证码不正确或已过期。");
    }

    try {
      const user = await prisma.$transaction(async (tx) => {
        const created = await tx.user.create({
          data: {
            email,
            passwordHash,
            nickname: input.nickname
          }
        });

        await tx.emailVerificationCode.update({
          where: { id: codeRecord.id },
          data: {
            userId: created.id,
            usedAt: new Date()
          }
        });

        return created;
      });
      res.status(201).json({ token: signAuthToken({ userId: user.id }), user: toUserResponse(user) });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        res.status(409).json({ error: "该邮箱已注册。" });
        return;
      }
      throw error;
    }
  })
);

router.post(
  "/password-reset-code",
  asyncRoute(async (req, res) => {
    const input = sendResetPasswordCodeSchema.parse(req.body);
    const email = normalizeVerificationEmail(input.email);
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new HttpError(404, "该邮箱未注册。");
    }

    const latestCode = await prisma.emailVerificationCode.findFirst({
      where: {
        email,
        purpose: RESET_PASSWORD_VERIFICATION_PURPOSE
      },
      orderBy: { createdAt: "desc" }
    });

    if (latestCode && Date.now() - latestCode.createdAt.getTime() < REGISTER_CODE_COOLDOWN_MS) {
      throw new HttpError(429, "验证码发送过于频繁，请 1 分钟后再试。");
    }

    const code = generateVerificationCode();
    await prisma.emailVerificationCode.deleteMany({
      where: {
        email,
        purpose: RESET_PASSWORD_VERIFICATION_PURPOSE,
        usedAt: null
      }
    });

    await prisma.emailVerificationCode.create({
      data: {
        userId: user.id,
        email,
        code,
        purpose: RESET_PASSWORD_VERIFICATION_PURPOSE,
        expiresAt: buildVerificationExpiry()
      }
    });

    await sendPasswordResetEmail(email, code);
    res.status(204).send();
  })
);

router.post(
  "/reset-password",
  asyncRoute(async (req, res) => {
    const input = resetPasswordSchema.parse(req.body);
    const email = normalizeVerificationEmail(input.email);
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new HttpError(404, "该邮箱未注册。");
    }

    const codeRecord = await prisma.emailVerificationCode.findFirst({
      where: {
        email,
        code: input.verificationCode,
        purpose: RESET_PASSWORD_VERIFICATION_PURPOSE,
        usedAt: null,
        expiresAt: {
          gt: new Date()
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    if (!codeRecord) {
      throw new HttpError(400, "验证码不正确或已过期。");
    }

    const passwordHash = await hashPassword(input.newPassword);
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { passwordHash }
      });

      await tx.emailVerificationCode.update({
        where: { id: codeRecord.id },
        data: { usedAt: new Date() }
      });
    });

    res.status(204).send();
  })
);

router.post(
  "/change-email-code",
  requireAuth,
  asyncRoute(async (req: AuthedRequest, res) => {
    const input = sendChangeEmailCodeSchema.parse(req.body);
    const userId = req.userId!;
    const newEmail = normalizeVerificationEmail(input.newEmail);
    const currentUser = await prisma.user.findUnique({ where: { id: userId } });
    if (!currentUser) {
      throw new HttpError(401, "请先登录。");
    }

    const existingUser = await prisma.user.findUnique({ where: { email: newEmail } });
    assertChangeEmailIsAllowed({
      currentEmail: currentUser.email,
      newEmail,
      existingUserId: existingUser?.id,
      currentUserId: userId
    });

    const latestCode = await prisma.emailVerificationCode.findFirst({
      where: {
        userId,
        email: newEmail,
        purpose: CHANGE_EMAIL_VERIFICATION_PURPOSE
      },
      orderBy: { createdAt: "desc" }
    });

    if (latestCode && Date.now() - latestCode.createdAt.getTime() < REGISTER_CODE_COOLDOWN_MS) {
      throw new HttpError(429, "验证码发送过于频繁，请 1 分钟后再试。");
    }

    const code = generateVerificationCode();
    await prisma.emailVerificationCode.deleteMany({
      where: {
        userId,
        email: newEmail,
        purpose: CHANGE_EMAIL_VERIFICATION_PURPOSE,
        usedAt: null
      }
    });

    await prisma.emailVerificationCode.create({
      data: {
        userId,
        email: newEmail,
        code,
        purpose: CHANGE_EMAIL_VERIFICATION_PURPOSE,
        expiresAt: buildVerificationExpiry()
      }
    });

    await sendChangeEmailVerificationEmail(newEmail, code);
    res.status(204).send();
  })
);

router.post(
  "/change-email",
  requireAuth,
  asyncRoute(async (req: AuthedRequest, res) => {
    const input = changeEmailSchema.parse(req.body);
    const userId = req.userId!;
    const newEmail = normalizeVerificationEmail(input.newEmail);
    const currentUser = await prisma.user.findUnique({ where: { id: userId } });
    if (!currentUser) {
      throw new HttpError(401, "请先登录。");
    }

    const existingUser = await prisma.user.findUnique({ where: { email: newEmail } });
    assertChangeEmailIsAllowed({
      currentEmail: currentUser.email,
      newEmail,
      existingUserId: existingUser?.id,
      currentUserId: userId
    });

    const codeRecord = await prisma.emailVerificationCode.findFirst({
      where: {
        userId,
        email: newEmail,
        code: input.verificationCode,
        purpose: CHANGE_EMAIL_VERIFICATION_PURPOSE,
        usedAt: null,
        expiresAt: {
          gt: new Date()
        }
      },
      orderBy: {
        createdAt: "desc"
      }
    });

    if (!codeRecord) {
      throw new HttpError(400, "验证码不正确或已过期。");
    }

    const user = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id: userId },
        data: { email: newEmail }
      });

      await tx.emailVerificationCode.update({
        where: { id: codeRecord.id },
        data: { usedAt: new Date() }
      });

      return updated;
    });

    res.json(toUserResponse(user));
  })
);

router.post(
  "/login",
  asyncRoute(async (req, res) => {
    const input = loginSchema.parse(req.body);
    const email = normalizeVerificationEmail(input.email);
    const user = await prisma.user.findUnique({ where: { email } });
    const passwordOk = user ? await verifyPassword(input.password, user.passwordHash) : false;

    if (!user || !passwordOk) {
      res.status(401).json({ error: "邮箱或密码不正确。" });
      return;
    }

    res.json({ token: signAuthToken({ userId: user.id }), user: toUserResponse(user) });
  })
);

export default router;
