import { Router } from "express";
import { requireAuth, type AuthedRequest } from "../middleware/auth.js";
import { HttpError } from "../middleware/error.js";
import { prisma } from "../prisma.js";
import { sendMessageSchema } from "../schemas/messages.js";
import { asyncRoute } from "./helpers.js";

const router = Router();

function orderedPair(firstId: string, secondId: string) {
  return [firstId, secondId].sort();
}

function userResponse(user: { id: string; nickname: string; avatar: string; bio: string }) {
  return {
    id: user.id,
    name: user.nickname,
    avatar: user.avatar,
    bio: user.bio
  };
}

async function findOrCreateConversation(currentUserId: string, otherUserId: string) {
  if (currentUserId === otherUserId) throw new HttpError(400, "不能给自己发送私信。");

  const otherUser = await prisma.user.findUnique({ where: { id: otherUserId } });
  if (!otherUser) throw new HttpError(404, "用户不存在。");

  const [participantAId, participantBId] = orderedPair(currentUserId, otherUserId);
  return prisma.conversation.upsert({
    where: { participantAId_participantBId: { participantAId, participantBId } },
    create: { participantAId, participantBId },
    update: {}
  });
}

async function getConversationForUser(conversationId: string, userId: string) {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      participantA: true,
      participantB: true,
      messages: { orderBy: { createdAt: "desc" }, take: 1 }
    }
  });

  if (!conversation || (conversation.participantAId !== userId && conversation.participantBId !== userId)) {
    throw new HttpError(404, "会话不存在。");
  }

  return conversation;
}

router.get(
  "/conversations",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    const conversations = await prisma.conversation.findMany({
      where: { OR: [{ participantAId: userId }, { participantBId: userId }] },
      orderBy: { updatedAt: "desc" },
      include: {
        participantA: true,
        participantB: true,
        messages: { orderBy: { createdAt: "desc" }, take: 1 }
      }
    });

    const unreadCounts = await prisma.directMessage.groupBy({
      by: ["conversationId"],
      where: {
        read: false,
        senderId: { not: userId },
        conversationId: { in: conversations.map((conversation) => conversation.id) }
      },
      _count: { _all: true }
    });
    const unreadByConversation = new Map(unreadCounts.map((item) => [item.conversationId, item._count._all]));

    res.json(
      conversations.map((conversation) => {
        const otherUser = conversation.participantAId === userId ? conversation.participantB : conversation.participantA;
        const lastMessage = conversation.messages[0] ?? null;
        return {
          id: conversation.id,
          otherUser: userResponse(otherUser),
          lastMessage: lastMessage
            ? {
                id: lastMessage.id,
                content: lastMessage.content,
                senderId: lastMessage.senderId,
                read: lastMessage.read,
                createdAt: lastMessage.createdAt.toISOString()
              }
            : null,
          unreadCount: unreadByConversation.get(conversation.id) ?? 0,
          updatedAt: conversation.updatedAt.toISOString()
        };
      })
    );
  })
);

router.get(
  "/conversations/:id/messages",
  requireAuth,
  asyncRoute(async (req, res) => {
    const userId = (req as AuthedRequest).userId!;
    const conversation = await getConversationForUser(req.params.id, userId);

    await prisma.directMessage.updateMany({
      where: { conversationId: conversation.id, senderId: { not: userId }, read: false },
      data: { read: true }
    });

    const messages = await prisma.directMessage.findMany({
      where: { conversationId: conversation.id },
      orderBy: { createdAt: "asc" }
    });
    res.json(
      messages.map((message) => ({
        id: message.id,
        conversationId: message.conversationId,
        senderId: message.senderId,
        content: message.content,
        read: message.read,
        createdAt: message.createdAt.toISOString()
      }))
    );
  })
);

router.post(
  "/users/:userId/messages",
  requireAuth,
  asyncRoute(async (req, res) => {
    const senderId = (req as AuthedRequest).userId!;
    const input = sendMessageSchema.parse(req.body);
    const conversation = await findOrCreateConversation(senderId, req.params.userId);
    const message = await prisma.directMessage.create({
      data: { conversationId: conversation.id, senderId, content: input.content }
    });
    res.status(201).json({
      id: message.id,
      conversationId: message.conversationId,
      senderId: message.senderId,
      content: message.content,
      read: message.read,
      createdAt: message.createdAt.toISOString()
    });
  })
);

export default router;
