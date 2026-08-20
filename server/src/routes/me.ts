import fs from "node:fs";
import path from "node:path";
import { Router } from "express";
import multer from "multer";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { HttpError } from "../middleware/error.js";
import { prisma } from "../prisma.js";
import { updateMeSchema } from "../schemas/auth.js";
import { asyncRoute } from "./helpers.js";

const router = Router();
const avatarDir = path.resolve(process.cwd(), "public", "uploads", "avatars");

fs.mkdirSync(avatarDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: avatarDir,
    filename: (req, file, callback) => {
      const userId = (req as AuthedRequest).userId ?? "user";
      const extensionByType: Record<string, string> = {
        "image/jpeg": ".jpg",
        "image/png": ".png",
        "image/webp": ".webp"
      };
      callback(null, `${userId}-${Date.now()}${extensionByType[file.mimetype] ?? path.extname(file.originalname)}`);
    }
  }),
  fileFilter: (_req, file, callback) => {
    const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
    if (!allowedTypes.has(file.mimetype)) {
      callback(new HttpError(400, "头像仅支持 JPG、PNG 或 WebP 图片。"));
      return;
    }
    callback(null, true);
  },
  limits: {
    fileSize: 3 * 1024 * 1024
  }
});

function selectUser() {
  return {
    id: true,
    email: true,
    nickname: true,
    avatar: true,
    bio: true,
    birthday: true,
    hobbies: true
  };
}

router.get(
  "/",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId;
    const user = await prisma.user.findUnique({ where: { id: userId }, select: selectUser() });
    if (!user) throw new HttpError(404, "用户不存在。");
    res.json(user);
  })
);

router.post(
  "/avatar",
  requireAuth,
  upload.single("avatar"),
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId;
    if (!req.file) throw new HttpError(400, "请选择要上传的头像图片。");

    const origin = `${req.protocol}://${req.get("host")}`;
    const avatar = `${origin}/uploads/avatars/${req.file.filename}`;
    const user = await prisma.user.update({
      where: { id: userId },
      data: { avatar },
      select: selectUser()
    });
    res.json(user);
  })
);

router.patch(
  "/",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId;
    const input = updateMeSchema.parse(req.body);
    const user = await prisma.user.update({
      where: { id: userId },
      data: input,
      select: selectUser()
    });
    res.json(user);
  })
);

export default router;
