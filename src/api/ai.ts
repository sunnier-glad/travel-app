import { apiRequest } from "./client";
import type { TravelPlanDay, TravelPlanReference } from "../types";

export interface PolishTravelNoteInput {
  title: string;
  location: string;
  content: string;
}

export interface PolishTravelNoteResult {
  ok?: boolean;
  polishedText?: string;
  text?: string;
  message: string;
}

export function polishTravelNote(input: PolishTravelNoteInput) {
  return apiRequest<PolishTravelNoteResult>("/api/ai/polish", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export interface GenerateTripPlanInput {
  destination: string;
  fromCity: string;
  budget: string;
  days: string;
  people: string;
  transport: string;
  stay: string;
  preferences: string[];
}

export interface GenerateTripPlanResult {
  title: string;
  summary: string;
  days: TravelPlanDay[];
  references: TravelPlanReference[];
  message: string;
  usedAi: boolean;
  aiGameStatus?: AiGameStatus;
}

export function generateTripPlan(input: GenerateTripPlanInput) {
  return apiRequest<GenerateTripPlanResult>("/api/ai/trip-plan", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export interface AiPlanChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AdjustTripPlanInput extends GenerateTripPlanInput {
  instruction: string;
  history: AiPlanChatMessage[];
  currentPlan: {
    title: string;
    summary: string;
    days: TravelPlanDay[];
    references: TravelPlanReference[];
  };
}

export function adjustTripPlan(input: AdjustTripPlanInput) {
  return apiRequest<GenerateTripPlanResult>("/api/ai/trip-plan/adjust", {
    method: "POST",
    body: JSON.stringify(input)
  });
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

export interface AiGameRound {
  id: string;
  startedAt: string;
  timeLimitSeconds: number;
}

export interface StartAiGameResult {
  round: AiGameRound;
  status: AiGameStatus;
}

export interface FinishAiGameResult {
  rewardCredits: number;
  status: AiGameStatus;
}

export function getAiGameStatus() {
  return apiRequest<AiGameStatus>("/api/ai/game-status");
}

export function startAiGame() {
  return apiRequest<StartAiGameResult>("/api/ai/game/start", { method: "POST" });
}

export function finishAiGame(input: { roundId: string; won: boolean; durationMs: number }) {
  return apiRequest<FinishAiGameResult>("/api/ai/game/finish", {
    method: "POST",
    body: JSON.stringify(input)
  });
}
