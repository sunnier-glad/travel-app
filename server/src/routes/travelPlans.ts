import { Router } from "express";
import { z } from "zod";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { HttpError } from "../middleware/error.js";
import { prisma } from "../prisma.js";
import { parseStoredRouteSegments, parseStoredRouteStops } from "../services/tripPlanRoutes.js";
import { asyncRoute } from "./helpers.js";

const router = Router();

const savePlanSchema = z.object({
  title: z.string().trim().min(1),
  destination: z.string().trim().min(1),
  fromCity: z.string().trim().default(""),
  budget: z.string().trim().default(""),
  days: z.coerce.number().int().min(1).max(10),
  people: z.string().trim().default("2"),
  transport: z.string().trim().default("高铁优先"),
  stay: z.string().trim().default("近景区"),
  preferences: z.array(z.string()).default([]),
  summary: z.string().trim().min(1),
  itinerary: z.array(z.object({ title: z.string(), items: z.array(z.string()) })).default([]),
  references: z.array(z.object({ id: z.string(), title: z.string(), location: z.string(), destination: z.string() })).default([]),
  routeMode: z.enum(["driving", "walking", "transit", "mixed"]).default("mixed"),
  routeStops: z
    .array(
      z.object({
        id: z.string().trim(),
        dayIndex: z.coerce.number().int().min(0),
        order: z.coerce.number().int().min(0),
        name: z.string().trim().min(1),
        type: z.enum(["start", "transport", "spot", "food", "stay", "other"]),
        description: z.string().trim().default(""),
        amapPoiId: z.string().trim().default(""),
        longitude: z.coerce.number().nullable().optional().default(null),
        latitude: z.coerce.number().nullable().optional().default(null),
        resolvedAddress: z.string().trim().default(""),
        resolutionStatus: z.enum(["pending", "resolved", "failed"]).default("pending")
      })
    )
    .default([]),
  routeSegments: z
    .array(
      z.object({
        id: z.string().trim(),
        fromStopId: z.string().trim().min(1),
        toStopId: z.string().trim().min(1),
        mode: z.enum(["driving", "walking", "transit", "mixed"]),
        status: z.enum(["line", "planned", "failed"]),
        polyline: z.array(z.string()).default([]),
        distanceText: z.string().trim().default(""),
        durationText: z.string().trim().default("")
      })
    )
    .default([])
});

function parseJsonArray<T>(value: string): T[] {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function serializePlan(plan: {
  id: string;
  title: string;
  destination: string;
  fromCity: string;
  budget: string;
  days: number;
  people: string;
  transport: string;
  stay: string;
  preferences: string;
  summary: string;
  itinerary: string;
  references: string;
  routeMode: string;
  routeStops: string;
  routeSegments: string;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: plan.id,
    title: plan.title,
    destination: plan.destination,
    fromCity: plan.fromCity,
    budget: plan.budget,
    days: plan.days,
    people: plan.people,
    transport: plan.transport,
    stay: plan.stay,
    preferences: parseJsonArray<string>(plan.preferences),
    summary: plan.summary,
    itinerary: parseJsonArray<{ title: string; items: string[] }>(plan.itinerary),
    references: parseJsonArray<{ id: string; title: string; location: string; destination: string }>(plan.references),
    routeMode: plan.routeMode === "driving" || plan.routeMode === "walking" || plan.routeMode === "transit" ? plan.routeMode : "mixed",
    routeStops: parseStoredRouteStops(plan.routeStops),
    routeSegments: parseStoredRouteSegments(plan.routeSegments),
    createdAt: plan.createdAt.toISOString(),
    updatedAt: plan.updatedAt.toISOString()
  };
}

router.get(
  "/",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    const plans = await prisma.travelPlan.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" }
    });
    res.json(plans.map(serializePlan));
  })
);

router.post(
  "/",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    const input = savePlanSchema.parse(req.body);
    const plan = await prisma.travelPlan.create({
      data: {
        userId,
        title: input.title,
        destination: input.destination,
        fromCity: input.fromCity,
        budget: input.budget,
        days: input.days,
        people: input.people,
        transport: input.transport,
        stay: input.stay,
        preferences: JSON.stringify(input.preferences),
        summary: input.summary,
        itinerary: JSON.stringify(input.itinerary),
        references: JSON.stringify(input.references),
        routeMode: input.routeMode,
        routeStops: JSON.stringify(input.routeStops),
        routeSegments: JSON.stringify(input.routeSegments)
      }
    });
    res.status(201).json(serializePlan(plan));
  })
);

router.patch(
  "/:id",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    const input = savePlanSchema.parse(req.body);
    const plan = await prisma.travelPlan.findUnique({ where: { id: req.params.id } });
    if (!plan || plan.userId !== userId) throw new HttpError(404, "旅行方案不存在。");

    const updated = await prisma.travelPlan.update({
      where: { id: plan.id },
      data: {
        title: input.title,
        destination: input.destination,
        fromCity: input.fromCity,
        budget: input.budget,
        days: input.days,
        people: input.people,
        transport: input.transport,
        stay: input.stay,
        preferences: JSON.stringify(input.preferences),
        summary: input.summary,
        itinerary: JSON.stringify(input.itinerary),
        references: JSON.stringify(input.references),
        routeMode: input.routeMode,
        routeStops: JSON.stringify(input.routeStops),
        routeSegments: JSON.stringify(input.routeSegments)
      }
    });

    res.json(serializePlan(updated));
  })
);

router.delete(
  "/:id",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    const plan = await prisma.travelPlan.findUnique({ where: { id: req.params.id } });
    if (!plan || plan.userId !== userId) throw new HttpError(404, "旅行方案不存在。");
    await prisma.travelPlan.delete({ where: { id: plan.id } });
    res.json({ ok: true });
  })
);

export default router;
