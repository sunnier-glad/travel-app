import { Prisma } from "@prisma/client";
import { Router } from "express";
import { prisma } from "../prisma.js";
import { loginSchema, registerSchema } from "../schemas/auth.js";
import { hashPassword, verifyPassword } from "../services/password.js";
import { signAuthToken } from "../services/token.js";
import { asyncRoute } from "./helpers.js";

const router = Router();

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
  "/register",
  asyncRoute(async (req, res) => {
    const input = registerSchema.parse(req.body);
    const passwordHash = await hashPassword(input.password);

    try {
      const user = await prisma.user.create({
        data: {
          email: input.email,
          passwordHash,
          nickname: input.nickname
        }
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
  "/login",
  asyncRoute(async (req, res) => {
    const input = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: input.email } });
    const passwordOk = user ? await verifyPassword(input.password, user.passwordHash) : false;

    if (!user || !passwordOk) {
      res.status(401).json({ error: "邮箱或密码不正确。" });
      return;
    }

    res.json({ token: signAuthToken({ userId: user.id }), user: toUserResponse(user) });
  })
);

export default router;
