import type { TripMateOverview } from "../types";
import { apiRequest } from "./client";

export function getTripMateRequests() {
  return apiRequest<TripMateOverview>("/api/trip-mate-requests").then((overview) => ({
    received: overview.received ?? [],
    sent: overview.sent ?? [],
    recruitingPosts: overview.recruitingPosts ?? []
  }));
}

export function applyTripMate(postId: string, message: string) {
  return apiRequest<{ id: string; status: string }>(`/api/posts/${postId}/trip-mate-requests`, {
    method: "POST",
    body: JSON.stringify({ message })
  });
}

export function acceptTripMateRequest(id: string) {
  return apiRequest<{ ok: true }>(`/api/trip-mate-requests/${id}/accept`, { method: "POST" });
}

export function rejectTripMateRequest(id: string) {
  return apiRequest<{ ok: true }>(`/api/trip-mate-requests/${id}/reject`, { method: "POST" });
}
