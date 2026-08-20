import type { FriendSearchResult, FriendsOverview } from "../types";
import { apiRequest, toQueryString } from "./client";

export function getFriendsOverview() {
  return apiRequest<FriendsOverview>("/api/friends");
}

export function searchUsersForFriend(query: string) {
  return apiRequest<FriendSearchResult[]>(`/api/friends/search${toQueryString({ q: query })}`);
}

export function sendFriendRequest(userId: string) {
  return apiRequest("/api/friends/requests", {
    method: "POST",
    body: JSON.stringify({ userId })
  });
}

export function acceptFriendRequest(requestId: string) {
  return apiRequest("/api/friends/requests/" + requestId + "/accept", { method: "POST" });
}

export function rejectFriendRequest(requestId: string) {
  return apiRequest("/api/friends/requests/" + requestId + "/reject", { method: "POST" });
}

export function removeFriend(userId: string) {
  return apiRequest("/api/friends/" + userId, { method: "DELETE" });
}
