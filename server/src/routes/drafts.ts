import { Router } from "express";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { HttpError } from "../middleware/error.js";
import { prisma } from "../prisma.js";
import { upsertDraftSchema } from "../schemas/drafts.js";
import { asyncRoute } from "./helpers.js";

const router = Router();

router.get(
  "/",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    const drafts = await prisma.draft.findMany({ where: { userId }, orderBy: { updatedAt: "desc" } });
    res.json(drafts.map((draft) => ({ ...draft, updatedAt: draft.updatedAt.toISOString() })));
  })
);

router.post(
  "/",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    const input = upsertDraftSchema.parse(req.body);
    const { id, ...data } = input;

    if (id) {
      const existing = await prisma.draft.findUnique({ where: { id } });
      if (!existing) throw new HttpError(404, "草稿不存在。");
      if (existing.userId !== userId) throw new HttpError(403, "只能修改自己的草稿。");
      const draft = await prisma.draft.update({ where: { id }, data });
      res.json({ ...draft, updatedAt: draft.updatedAt.toISOString() });
      return;
    }

    const draft = await prisma.draft.create({
      data: {
        title: data.title,
        content: data.content,
        location: data.location,
        destination: data.destination,
        category: data.category,
        coverImage: data.coverImage,
        isRecruiting: data.isRecruiting,
        tripStartDate: data.tripStartDate,
        tripPeopleLimit: data.tripPeopleLimit,
        tripBudget: data.tripBudget,
        tripPreference: data.tripPreference,
        user: { connect: { id: userId } }
      }
    });
    res.status(201).json({ ...draft, updatedAt: draft.updatedAt.toISOString() });
  })
);

router.delete(
  "/:id",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    const existing = await prisma.draft.findUnique({ where: { id: req.params.id } });
    if (!existing) throw new HttpError(404, "草稿不存在。");
    if (existing.userId !== userId) throw new HttpError(403, "只能删除自己的草稿。");
    await prisma.draft.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  })
);

export default router;
