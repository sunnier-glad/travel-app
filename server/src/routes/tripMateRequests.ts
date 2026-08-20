import { Router } from "express";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { HttpError } from "../middleware/error.js";
import { prisma } from "../prisma.js";
import { asyncRoute } from "./helpers.js";

const router = Router();
const pendingStatus = "pending";
const acceptedStatus = "accepted";
const rejectedStatus = "rejected";

function orderedPair(firstId: string, secondId: string) {
  return [firstId, secondId].sort();
}

function publicUser(user: { id: string; nickname: string; avatar: string; bio: string }) {
  return {
    id: user.id,
    name: user.nickname,
    avatar: user.avatar,
    bio: user.bio
  };
}

const requestInclude = {
  post: { include: { images: { orderBy: { sortOrder: "asc" as const } }, tripMateRequests: { select: { status: true } } } },
  author: true,
  requester: true
};

function getRecruitingStatus(post: { isRecruiting: boolean; tripPeopleLimit: string; tripMateRequests: { status: string }[] }) {
  const acceptedCount = post.tripMateRequests.filter((request) => request.status === acceptedStatus).length;
  const peopleLimit = Number.parseInt(post.tripPeopleLimit.match(/\d+/)?.[0] ?? "", 10);
  const isFull = Boolean(post.isRecruiting && Number.isFinite(peopleLimit) && peopleLimit > 0 && acceptedCount >= peopleLimit);
  return { acceptedCount, isFull };
}

function mapPostSummary(post: {
  id: string;
  title: string;
  location: string;
  destination: string;
  coverImage: string;
  isRecruiting: boolean;
  tripStartDate: string;
  tripPeopleLimit: string;
  tripBudget: string;
  tripPreference: string;
  images: { url: string }[];
  tripMateRequests: { status: string }[];
}) {
  const recruitingStatus = getRecruitingStatus(post);
  return {
    id: post.id,
    title: post.title,
    location: post.location,
    destination: post.destination,
    coverImage: post.coverImage,
    images: post.images.length ? post.images.map((image) => image.url) : [post.coverImage].filter(Boolean),
    isRecruiting: post.isRecruiting,
    tripStartDate: post.tripStartDate,
    tripPeopleLimit: post.tripPeopleLimit,
    tripBudget: post.tripBudget,
    tripPreference: post.tripPreference,
    tripMateAcceptedCount: recruitingStatus.acceptedCount,
    tripMateIsFull: recruitingStatus.isFull
  };
}

function mapRequest(request: Awaited<ReturnType<typeof prisma.tripMateRequest.findMany>>[number] & {
  post: {
    id: string;
    title: string;
    location: string;
    destination: string;
    coverImage: string;
    isRecruiting: boolean;
    tripStartDate: string;
    tripPeopleLimit: string;
    tripBudget: string;
    tripPreference: string;
    images: { url: string }[];
    tripMateRequests: { status: string }[];
  };
  author: { id: string; nickname: string; avatar: string; bio: string };
  requester: { id: string; nickname: string; avatar: string; bio: string };
}) {
  return {
    id: request.id,
    status: request.status,
    message: request.message,
    createdAt: request.createdAt.toISOString(),
    updatedAt: request.updatedAt.toISOString(),
    post: mapPostSummary(request.post),
    author: publicUser(request.author),
    requester: publicUser(request.requester)
  };
}

async function createNotification(userId: string, type: string, title: string, content: string) {
  await prisma.notification.create({ data: { userId, type, title, content } });
}

router.get(
  "/",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    const [received, sent, recruitingPosts] = await Promise.all([
      prisma.tripMateRequest.findMany({
        where: { authorId: userId },
        orderBy: { createdAt: "desc" },
        include: requestInclude
      }),
      prisma.tripMateRequest.findMany({
        where: { requesterId: userId },
        orderBy: { createdAt: "desc" },
        include: requestInclude
      }),
      prisma.post.findMany({
        where: { authorId: userId, isRecruiting: true },
        orderBy: { createdAt: "desc" },
        include: { images: { orderBy: { sortOrder: "asc" } }, tripMateRequests: { select: { status: true } } }
      })
    ]);

    res.json({
      received: received.map(mapRequest),
      sent: sent.map(mapRequest),
      recruitingPosts: recruitingPosts.map(mapPostSummary)
    });
  })
);

router.post(
  "/:id/accept",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    const request = await prisma.tripMateRequest.findUnique({
      where: { id: req.params.id },
      include: { post: true, requester: true }
    });
    if (!request || request.authorId !== userId || request.status !== pendingStatus) {
      throw new HttpError(404, "同行申请不存在。");
    }

    const [participantAId, participantBId] = orderedPair(request.authorId, request.requesterId);
    await prisma.$transaction([
      prisma.tripMateRequest.update({ where: { id: request.id }, data: { status: acceptedStatus } }),
      prisma.conversation.upsert({
        where: { participantAId_participantBId: { participantAId, participantBId } },
        create: { participantAId, participantBId },
        update: {}
      })
    ]);
    await createNotification(request.requesterId, "recommendation", "同行申请已通过", `你申请的「${request.post.title}」已通过，可以私信沟通。`);
    res.json({ ok: true });
  })
);

router.post(
  "/:id/reject",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    const request = await prisma.tripMateRequest.findUnique({
      where: { id: req.params.id },
      include: { post: true }
    });
    if (!request || request.authorId !== userId || request.status !== pendingStatus) {
      throw new HttpError(404, "同行申请不存在。");
    }

    await prisma.tripMateRequest.update({ where: { id: request.id }, data: { status: rejectedStatus } });
    await createNotification(request.requesterId, "recommendation", "同行申请已处理", `你申请的「${request.post.title}」暂未通过。`);
    res.json({ ok: true });
  })
);

export default router;
