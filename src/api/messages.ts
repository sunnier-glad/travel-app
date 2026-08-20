import type { ConversationSummary, DirectMessage } from "../types";
import { apiRequest } from "./client";

export function getConversations() {
  return apiRequest<ConversationSummary[]>("/api/messages/conversations");
}

export function getConversationMessages(conversationId: string) {
  return apiRequest<DirectMessage[]>(`/api/messages/conversations/${conversationId}/messages`);
}

export function sendDirectMessage(userId: string, content: string) {
  return apiRequest<DirectMessage>(`/api/messages/users/${userId}/messages`, {
    method: "POST",
    body: JSON.stringify({ content })
  });
}
