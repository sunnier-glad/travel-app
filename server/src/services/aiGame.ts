import type { Prisma, PrismaClient } from "@prisma/client";
import { HttpError } from "../middleware/error.js";
import { prisma } from "../prisma.js";

export const DAILY_GAME_LIMIT = 0;
export const UNLIMITED_DAILY_GAME_REMAINING = 999999;
export const MAX_AI_PLAN_CREDITS = 10;
export const AI_GAME_TIME_LIMIT_SECONDS = 15;

type DbClient = PrismaClient | Prisma.TransactionClient;

interface AiGameStateRecord {
  userId: string;
  aiPlanCredits: number;
  dailyGameLimit: number;
  dailyGamePlayed: number;
  dailyGameWon: number;
  dailyResetDate: string;
  updatedAt: Date;
}

export interface AiGameStatus {
  aiPlanCredits: number;
  dailyGameLimit: number;
  dailyGamePlayed: number;
  dailyGameWon: number;
  dailyGameRemaining: number;
  dailyGameUnlimited: boolean;
  dailyResetDate: string;
  nextResetAt: string;
}

export interface AiGameRoundStart {
  id: string;
  startedAt: string;
  timeLimitSeconds: number;
}

export function getShanghaiDateKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function getNextShanghaiResetIso(date = new Date()) {
  const [year, month, day] = getShanghaiDateKey(date).split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + 1, -8, 0, 0, 0)).toISOString();
}

export function toAiGameStatus(state: AiGameStateRecord, now = new Date()): AiGameStatus {
  const played = Math.max(0, state.dailyGamePlayed);
  return {
    aiPlanCredits: Math.max(0, state.aiPlanCredits),
    dailyGameLimit: DAILY_GAME_LIMIT,
    dailyGamePlayed: played,
    dailyGameWon: Math.max(0, state.dailyGameWon),
    dailyGameRemaining: UNLIMITED_DAILY_GAME_REMAINING,
    dailyGameUnlimited: true,
    dailyResetDate: state.dailyResetDate,
    nextResetAt: getNextShanghaiResetIso(now)
  };
}

async function getOrCreateAiGameState(client: DbClient, userId: string, now = new Date()) {
  const today = getShanghaiDateKey(now);
  const existing = await client.aiGameState.findUnique({ where: { userId } });

  if (!existing) {
    return client.aiGameState.create({
      data: {
        userId,
        dailyGameLimit: DAILY_GAME_LIMIT,
        dailyResetDate: today
      }
    });
  }

  if (existing.dailyResetDate !== today) {
    return client.aiGameState.update({
      where: { userId },
      data: {
        dailyGameLimit: DAILY_GAME_LIMIT,
        dailyGamePlayed: 0,
        dailyGameWon: 0,
        dailyResetDate: today
      }
    });
  }

  return existing;
}

export async function getAiGameStatus(userId: string) {
  const state = await getOrCreateAiGameState(prisma, userId);
  return toAiGameStatus(state);
}

export async function startAiGame(userId: string) {
  return prisma.$transaction(async (tx) => {
    const state = await getOrCreateAiGameState(tx, userId);

    const [nextState, round] = await Promise.all([
      tx.aiGameState.update({
        where: { userId },
        data: { dailyGamePlayed: { increment: 1 } }
      }),
      tx.aiGameRound.create({
        data: { userId }
      })
    ]);

    return {
      round: {
        id: round.id,
        startedAt: round.startedAt.toISOString(),
        timeLimitSeconds: AI_GAME_TIME_LIMIT_SECONDS
      } satisfies AiGameRoundStart,
      status: toAiGameStatus(nextState)
    };
  });
}

export async function finishAiGame(input: { userId: string; roundId: string; won: boolean; durationMs?: number }) {
  return prisma.$transaction(async (tx) => {
    const round = await tx.aiGameRound.findUnique({ where: { id: input.roundId } });
    if (!round) throw new HttpError(404, "小游戏记录不存在。");
    if (round.userId !== input.userId) throw new HttpError(403, "只能结算自己的小游戏。");
    if (round.status !== "started") throw new HttpError(400, "这局小游戏已经结算过了。");

    const state = await getOrCreateAiGameState(tx, input.userId);
    const rewardCredits = input.won && state.aiPlanCredits < MAX_AI_PLAN_CREDITS ? 1 : 0;
    const nextCredits = Math.min(MAX_AI_PLAN_CREDITS, state.aiPlanCredits + rewardCredits);

    const [nextState] = await Promise.all([
      tx.aiGameState.update({
        where: { userId: input.userId },
        data: {
          aiPlanCredits: nextCredits,
          dailyGameWon: input.won ? { increment: 1 } : undefined
        }
      }),
      tx.aiGameRound.update({
        where: { id: input.roundId },
        data: {
          status: "finished",
          finishedAt: new Date(),
          won: input.won,
          durationMs: typeof input.durationMs === "number" ? Math.max(0, Math.floor(input.durationMs)) : null,
          rewardCredits
        }
      })
    ]);

    return {
      rewardCredits,
      status: toAiGameStatus(nextState)
    };
  });
}

export async function ensureAiPlanCredit(userId: string) {
  const status = await getAiGameStatus(userId);
  if (status.aiPlanCredits <= 0) {
    throw new HttpError(402, "AI 分析机会不足，先完成小游戏挑战。");
  }
  return status;
}

export async function consumeAiPlanCredit(userId: string) {
  const result = await prisma.aiGameState.updateMany({
    where: { userId, aiPlanCredits: { gt: 0 } },
    data: { aiPlanCredits: { decrement: 1 } }
  });

  if (result.count === 0) {
    throw new HttpError(402, "AI 分析机会不足，先完成小游戏挑战。");
  }

  return getAiGameStatus(userId);
}
