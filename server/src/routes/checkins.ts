import { Router } from "express";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { HttpError } from "../middleware/error.js";
import { prisma } from "../prisma.js";
import { asyncRoute } from "./helpers.js";

const router = Router();

function mapCheckin(checkin: {
  id: string;
  title: string;
  location: string;
  destination: string;
  placeName: string;
  placeAddress: string;
  longitude: number | null;
  latitude: number | null;
  amapPoiId: string;
  stage: string;
  note: string;
  coverImage: string;
  visitedAt: Date;
  createdAt: Date;
}) {
  return {
    id: checkin.id,
    title: checkin.title,
    location: checkin.location,
    destination: checkin.destination,
    placeName: checkin.placeName,
    placeAddress: checkin.placeAddress,
    longitude: checkin.longitude,
    latitude: checkin.latitude,
    amapPoiId: checkin.amapPoiId,
    stage: checkin.stage,
    note: checkin.note,
    coverImage: checkin.coverImage,
    visitedAt: checkin.visitedAt.toISOString(),
    createdAt: checkin.createdAt.toISOString()
  };
}

function parseCoordinate(value: unknown) {
  if (value === undefined || value === null || value === "") return null;
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return null;
  return parsed;
}

// GET /api/checkins — 获取当前用户所有打卡
router.get(
  "/",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    const checkins = await prisma.checkin.findMany({
      where: { userId },
      orderBy: { visitedAt: "desc" }
    });
    res.json(checkins.map(mapCheckin));
  })
);

// POST /api/checkins — 新增打卡
router.post(
  "/",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    const { title, location, destination, placeName, placeAddress, longitude, latitude, amapPoiId, stage, note, coverImage, visitedAt } = req.body as {
      title?: string;
      location?: string;
      destination?: string;
      placeName?: string;
      placeAddress?: string;
      longitude?: number | string | null;
      latitude?: number | string | null;
      amapPoiId?: string;
      stage?: string;
      note?: string;
      coverImage?: string;
      visitedAt?: string;
    };

    if (!title?.trim()) throw new HttpError(400, "请填写打卡标题。");
    if (!location?.trim()) throw new HttpError(400, "请填写打卡地点。");
    if (!visitedAt) throw new HttpError(400, "请选择打卡日期。");

    const date = new Date(visitedAt);
    if (Number.isNaN(date.getTime())) throw new HttpError(400, "打卡日期格式不正确。");

    const checkin = await prisma.checkin.create({
      data: {
        userId,
        title: title.trim(),
        location: location.trim(),
        destination: destination?.trim() ?? "",
        placeName: placeName?.trim() ?? "",
        placeAddress: placeAddress?.trim() ?? "",
        longitude: parseCoordinate(longitude),
        latitude: parseCoordinate(latitude),
        amapPoiId: amapPoiId?.trim() ?? "",
        stage: stage?.trim() || "景点",
        note: note?.trim() ?? "",
        coverImage: coverImage?.trim() ?? "",
        visitedAt: date
      }
    });

    res.status(201).json(mapCheckin(checkin));
  })
);

// PATCH /api/checkins/:id — 更新打卡
router.patch(
  "/:id",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    const existing = await prisma.checkin.findUnique({ where: { id: req.params.id } });
    if (!existing) throw new HttpError(404, "打卡记录不存在。");
    if (existing.userId !== userId) throw new HttpError(403, "只能修改自己的打卡记录。");

    const { title, location, destination, placeName, placeAddress, longitude, latitude, amapPoiId, stage, note, coverImage, visitedAt } = req.body as {
      title?: string;
      location?: string;
      destination?: string;
      placeName?: string;
      placeAddress?: string;
      longitude?: number | string | null;
      latitude?: number | string | null;
      amapPoiId?: string;
      stage?: string;
      note?: string;
      coverImage?: string;
      visitedAt?: string;
    };

    const checkin = await prisma.checkin.update({
      where: { id: req.params.id },
      data: {
        ...(title !== undefined ? { title: title.trim() } : {}),
        ...(location !== undefined ? { location: location.trim() } : {}),
        ...(destination !== undefined ? { destination: destination.trim() } : {}),
        ...(placeName !== undefined ? { placeName: placeName.trim() } : {}),
        ...(placeAddress !== undefined ? { placeAddress: placeAddress.trim() } : {}),
        ...(longitude !== undefined ? { longitude: parseCoordinate(longitude) } : {}),
        ...(latitude !== undefined ? { latitude: parseCoordinate(latitude) } : {}),
        ...(amapPoiId !== undefined ? { amapPoiId: amapPoiId.trim() } : {}),
        ...(stage !== undefined ? { stage: stage.trim() || "景点" } : {}),
        ...(note !== undefined ? { note: note.trim() } : {}),
        ...(coverImage !== undefined ? { coverImage: coverImage.trim() } : {}),
        ...(visitedAt ? { visitedAt: new Date(visitedAt) } : {})
      }
    });

    res.json(mapCheckin(checkin));
  })
);

// DELETE /api/checkins/:id — 删除打卡
router.delete(
  "/:id",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    const existing = await prisma.checkin.findUnique({ where: { id: req.params.id } });
    if (!existing) throw new HttpError(404, "打卡记录不存在。");
    if (existing.userId !== userId) throw new HttpError(403, "只能删除自己的打卡记录。");

    await prisma.checkin.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  })
);

export default router;
