import type { Draft } from "../types";
import { apiRequest } from "./client";

export interface SaveDraftInput {
  id?: string;
  title: string;
  content: string;
  location: string;
  destination: string;
  category: string;
  coverImage: string;
  isRecruiting?: boolean;
  tripStartDate?: string;
  tripPeopleLimit?: string;
  tripBudget?: string;
  tripPreference?: string;
}

function normalizeDraft(draft: Draft & { destination?: string }): Draft {
  return {
    ...draft,
    isRecruiting: Boolean(draft.isRecruiting),
    tripStartDate: draft.tripStartDate ?? "",
    tripPeopleLimit: draft.tripPeopleLimit ?? "",
    tripBudget: draft.tripBudget ?? "",
    tripPreference: draft.tripPreference ?? "",
    destinationId: draft.destinationId || draft.destination || ""
  };
}

export async function getDrafts() {
  const drafts = await apiRequest<Draft[]>("/api/drafts");
  return drafts.map(normalizeDraft);
}

export async function saveDraft(input: SaveDraftInput) {
  const draft = await apiRequest<Draft>("/api/drafts", {
    method: "POST",
    body: JSON.stringify(input)
  });
  return normalizeDraft(draft);
}

export function deleteDraft(id: string) {
  return apiRequest<{ ok: true }>(`/api/drafts/${id}`, { method: "DELETE" });
}
