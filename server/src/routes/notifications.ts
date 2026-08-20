import { Router } from "express";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { prisma } from "../prisma.js";
import { asyncRoute } from "./helpers.js";

const router = Router();

router.get(
  "/",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    const notifications = await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" }
    });
    res.json(notifications.map((item) => ({ ...item, createdAt: item.createdAt.toISOString() })));
  })
);

router.post(
  "/read-all",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    await prisma.notification.updateMany({ where: { userId, read: false }, data: { read: true } });
    res.json({ ok: true });
  })
);

router.post(
  "/:id/read",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    await prisma.notification.updateMany({ where: { id: req.params.id, userId }, data: { read: true } });
    res.json({ ok: true });
  })
);

export default router;
