import { Router } from "express";
import { z } from "zod";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { prisma } from "../prisma.js";
import { adjustTripPlan, generateTripPlan, polishTravelNote, type TripPlanAdjustInput, type TripPlanInput } from "../services/ai.js";
import { asyncRoute } from "./helpers.js";

const router = Router();

const polishSchema = z.object({
  content: z.string().min(1)
});

const tripPlanSchema = z.object({
  destination: z.string().trim().min(1),
  fromCity: z.string().trim().default(""),
  budget: z.string().trim().default(""),
  days: z.coerce.number().int().min(1).max(10),
  people: z.string().trim().default("2"),
  transport: z.string().trim().default("高铁优先"),
  stay: z.string().trim().default("近景区"),
  preferences: z.array(z.string().trim()).default([])
});

const planReferenceSchema = z.object({
  id: z.string().trim().default(""),
  title: z.string().trim().default(""),
  location: z.string().trim().default(""),
  destination: z.string().trim().default("")
});

const planDaySchema = z.object({
  title: z.string().trim().default(""),
  items: z.array(z.string().trim()).default([])
});

const planStopSchema = z.object({
  id: z.string().trim().default(""),
  dayIndex: z.coerce.number().int().min(0).default(0),
  order: z.coerce.number().int().min(0).default(0),
  name: z.string().trim().min(1),
  type: z.enum(["start", "transport", "spot", "food", "stay", "other"]).default("spot"),
  description: z.string().trim().default(""),
  amapPoiId: z.string().trim().default(""),
  longitude: z.coerce.number().nullable().optional().default(null),
  latitude: z.coerce.number().nullable().optional().default(null),
  resolvedAddress: z.string().trim().default(""),
  resolutionStatus: z.enum(["pending", "resolved", "failed"]).default("pending")
});

const tripPlanAdjustSchema = tripPlanSchema.extend({
  instruction: z.string().trim().min(1).max(500),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().trim().min(1).max(500)
      })
    )
    .max(12)
    .default([]),
  currentPlan: z.object({
    title: z.string().trim().default(""),
    summary: z.string().trim().default(""),
    days: z.array(planDaySchema).default([]),
    references: z.array(planReferenceSchema).default([]),
    routeMode: z.enum(["driving", "walking", "transit", "mixed"]).default("mixed"),
    routeStops: z.array(planStopSchema).default([])
  })
});

async function findTripPlanReferences(destination: string) {
  const posts = await prisma.post.findMany({
    where: {
      OR: [
        { destination: { contains: destination } },
        { location: { contains: destination } },
        { title: { contains: destination } }
      ]
    },
    orderBy: { createdAt: "desc" },
    take: 4,
    select: { id: true, title: true, location: true, destination: true }
  });

  return posts.length > 0
    ? posts
    : await prisma.post.findMany({
        orderBy: { createdAt: "desc" },
        take: 4,
        select: { id: true, title: true, location: true, destination: true }
      });
}

router.post(
  "/polish",
  requireAuth,
  asyncRoute(async (req, res) => {
    const input = polishSchema.parse(req.body);
    res.json(await polishTravelNote(input.content));
  })
);

router.post(
  "/trip-plan",
  requireAuth,
  asyncRoute(async (req, res) => {
    const input = tripPlanSchema.parse(req.body) as TripPlanInput;
    const fallbackPosts = await findTripPlanReferences(input.destination);

    void (req as AuthedRequest).userId;
    res.json(await generateTripPlan(input, fallbackPosts));
  })
);

router.post(
  "/trip-plan/adjust",
  requireAuth,
  asyncRoute(async (req, res) => {
    const input = tripPlanAdjustSchema.parse(req.body) as TripPlanAdjustInput;
    const fallbackPosts = await findTripPlanReferences(input.destination);

    void (req as AuthedRequest).userId;
    res.json(await adjustTripPlan(input, fallbackPosts));
  })
);

export default router;
