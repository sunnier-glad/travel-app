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

async function ensureUserExists(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new HttpError(404, "用户不存在。");
  return user;
}

async function findFriendship(currentUserId: string, otherUserId: string) {
  const [userAId, userBId] = orderedPair(currentUserId, otherUserId);
  return prisma.friendship.findUnique({ where: { userAId_userBId: { userAId, userBId } } });
}

async function createFriendship(currentUserId: string, otherUserId: string) {
  const [userAId, userBId] = orderedPair(currentUserId, otherUserId);
  return prisma.friendship.upsert({
    where: { userAId_userBId: { userAId, userBId } },
    create: { userAId, userBId },
    update: {}
  });
}

function requestResponse(request: {
  id: string;
  status: string;
  createdAt: Date;
  requester: { id: string; nickname: string; avatar: string; bio: string };
  addressee: { id: string; nickname: string; avatar: string; bio: string };
}) {
  return {
    id: request.id,
    status: request.status,
    requester: publicUser(request.requester),
    addressee: publicUser(request.addressee),
    createdAt: request.createdAt.toISOString()
  };
}

router.get(
  "/",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    const [friendships, incomingRequests, outgoingRequests] = await Promise.all([
      prisma.friendship.findMany({
        where: { OR: [{ userAId: userId }, { userBId: userId }] },
        orderBy: { createdAt: "desc" },
        include: { userA: true, userB: true }
      }),
      prisma.friendRequest.findMany({
        where: { addresseeId: userId, status: pendingStatus },
        orderBy: { createdAt: "desc" },
        include: { requester: true, addressee: true }
      }),
      prisma.friendRequest.findMany({
        where: { requesterId: userId, status: pendingStatus },
        orderBy: { createdAt: "desc" },
        include: { requester: true, addressee: true }
      })
    ]);

    res.json({
      friends: friendships.map((friendship) => publicUser(friendship.userAId === userId ? friendship.userB : friendship.userA)),
      incomingRequests: incomingRequests.map(requestResponse),
      outgoingRequests: outgoingRequests.map(requestResponse)
    });
  })
);

router.get(
  "/search",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    const query = typeof req.query.q === "string" ? req.query.q.trim() : "";
    if (!query) {
      res.json([]);
      return;
    }

    const users = await prisma.user.findMany({
      where: {
        id: { not: userId },
        OR: [{ nickname: { contains: query } }, { email: { contains: query } }]
      },
      orderBy: { createdAt: "desc" },
      take: 20
    });
    const userIds = users.map((user) => user.id);

    const [friendships, requests] = await Promise.all([
      prisma.friendship.findMany({
        where: {
          OR: [
            { userAId: userId, userBId: { in: userIds } },
            { userBId: userId, userAId: { in: userIds } }
          ]
        }
      }),
      prisma.friendRequest.findMany({
        where: {
          status: pendingStatus,
          OR: [
            { requesterId: userId, addresseeId: { in: userIds } },
            { addresseeId: userId, requesterId: { in: userIds } }
          ]
        }
      })
    ]);

    const friendshipSet = new Set(friendships.map((friendship) => orderedPair(friendship.userAId, friendship.userBId).join(":")));
    const requestByUserId = new Map<string, "incoming" | "outgoing">();
    requests.forEach((request) => {
      if (request.requesterId === userId) requestByUserId.set(request.addresseeId, "outgoing");
      if (request.addresseeId === userId) requestByUserId.set(request.requesterId, "incoming");
    });

    res.json(
      users.map((user) => {
        const key = orderedPair(userId, user.id).join(":");
        return {
          ...publicUser(user),
          friendshipStatus: friendshipSet.has(key) ? "friends" : requestByUserId.get(user.id) ?? "none"
        };
      })
    );
  })
);

router.post(
  "/requests",
  requireAuth,
  asyncRoute(async (req, res) => {
    const requesterId = (req as AuthedRequest).userId!;
    const addresseeId = typeof req.body?.userId === "string" ? req.body.userId : "";
    if (!addresseeId) throw new HttpError(400, "请选择要添加的用户。");
    if (requesterId === addresseeId) throw new HttpError(400, "不能添加自己为好友。");

    await ensureUserExists(addresseeId);
    if (await findFriendship(requesterId, addresseeId)) throw new HttpError(400, "你们已经是好友了。");

    const reciprocal = await prisma.friendRequest.findUnique({
      where: { requesterId_addresseeId: { requesterId: addresseeId, addresseeId: requesterId } },
      include: { requester: true, addressee: true }
    });
    if (reciprocal?.status === pendingStatus) {
      await prisma.$transaction([
        prisma.friendRequest.update({ where: { id: reciprocal.id }, data: { status: acceptedStatus } }),
        prisma.friendship.upsert({
          where: { userAId_userBId: { userAId: orderedPair(requesterId, addresseeId)[0], userBId: orderedPair(requesterId, addresseeId)[1] } },
          create: { userAId: orderedPair(requesterId, addresseeId)[0], userBId: orderedPair(requesterId, addresseeId)[1] },
          update: {}
        })
      ]);
      res.status(201).json({ accepted: true });
      return;
    }

    const request = await prisma.friendRequest.upsert({
      where: { requesterId_addresseeId: { requesterId, addresseeId } },
      create: { requesterId, addresseeId },
      update: { status: pendingStatus },
      include: { requester: true, addressee: true }
    });
    res.status(201).json(requestResponse(request));
  })
);

router.post(
  "/requests/:id/accept",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    const request = await prisma.friendRequest.findUnique({
      where: { id: req.params.id },
      include: { requester: true, addressee: true }
    });
    if (!request || request.addresseeId !== userId || request.status !== pendingStatus) {
      throw new HttpError(404, "好友申请不存在。");
    }

    await prisma.$transaction([
      prisma.friendRequest.update({ where: { id: request.id }, data: { status: acceptedStatus } }),
      prisma.friendship.upsert({
        where: {
          userAId_userBId: {
            userAId: orderedPair(request.requesterId, request.addresseeId)[0],
            userBId: orderedPair(request.requesterId, request.addresseeId)[1]
          }
        },
        create: {
          userAId: orderedPair(request.requesterId, request.addresseeId)[0],
          userBId: orderedPair(request.requesterId, request.addresseeId)[1]
        },
        update: {}
      })
    ]);
    res.json({ ok: true });
  })
);

router.post(
  "/requests/:id/reject",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    const request = await prisma.friendRequest.findUnique({ where: { id: req.params.id } });
    if (!request || request.addresseeId !== userId || request.status !== pendingStatus) {
      throw new HttpError(404, "好友申请不存在。");
    }
    await prisma.friendRequest.update({ where: { id: request.id }, data: { status: rejectedStatus } });
    res.json({ ok: true });
  })
);

router.delete(
  "/:userId",
  requireAuth,
  asyncRoute(async (req, res) => {
    const currentUserId = (req as AuthedRequest).userId!;
    const otherUserId = req.params.userId;
    if (!otherUserId) throw new HttpError(400, "请选择要删除的好友。");
    if (currentUserId === otherUserId) throw new HttpError(400, "不能删除自己。");

    const [userAId, userBId] = orderedPair(currentUserId, otherUserId);
    const result = await prisma.friendship.deleteMany({
      where: { userAId, userBId }
    });

    if (result.count === 0) throw new HttpError(404, "好友关系不存在。");
    res.json({ ok: true });
  })
);

export default router;
