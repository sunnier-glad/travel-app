import type { TravelPlan } from "../types";
import { apiRequest } from "./client";

export interface SaveTravelPlanInput {
  title: string;
  destination: string;
  fromCity: string;
  budget: string;
  days: number;
  people: string;
  transport: string;
  stay: string;
  preferences: string[];
  summary: string;
  itinerary: TravelPlan["itinerary"];
  references: TravelPlan["references"];
  routeMode: TravelPlan["routeMode"];
  routeStops: TravelPlan["routeStops"];
  routeSegments: TravelPlan["routeSegments"];
}

export function getTravelPlans() {
  return apiRequest<TravelPlan[]>("/api/travel-plans");
}

export function saveTravelPlan(input: SaveTravelPlanInput) {
  return apiRequest<TravelPlan>("/api/travel-plans", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export function updateTravelPlan(id: string, input: SaveTravelPlanInput) {
  return apiRequest<TravelPlan>("/api/travel-plans/" + id, {
    method: "PATCH",
    body: JSON.stringify(input)
  });
}

export function deleteTravelPlan(id: string) {
  return apiRequest<{ ok: true }>("/api/travel-plans/" + id, { method: "DELETE" });
}
