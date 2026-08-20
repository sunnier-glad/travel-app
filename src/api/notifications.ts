import type { AppNotification } from "../types";
import { apiRequest } from "./client";

export function getNotifications() {
  return apiRequest<AppNotification[]>("/api/notifications");
}

export function markAllNotificationsRead() {
  return apiRequest<{ ok: true }>("/api/notifications/read-all", { method: "POST" });
}

export function markNotificationRead(id: string) {
  return apiRequest<{ ok: true }>(`/api/notifications/${id}/read`, { method: "POST" });
}
