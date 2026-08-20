import { apiRequest } from "./client";
import type { TravelPlanDay, TravelPlanReference, TravelPlanRouteMode, TravelPlanRouteSegment, TravelPlanRouteStop } from "../types";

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
  routeMode: TravelPlanRouteMode;
  routeStops: TravelPlanRouteStop[];
  routeSegments: TravelPlanRouteSegment[];
  message: string;
  usedAi: boolean;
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
    routeMode: TravelPlanRouteMode;
    routeStops: TravelPlanRouteStop[];
  };
}

export function adjustTripPlan(input: AdjustTripPlanInput) {
  return apiRequest<GenerateTripPlanResult>("/api/ai/trip-plan/adjust", {
    method: "POST",
    body: JSON.stringify(input)
  });
}
