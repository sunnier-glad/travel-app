import { apiRequest } from "./client";
import type { Checkin } from "../types";

export async function getCheckins(): Promise<Checkin[]> {
  return apiRequest<Checkin[]>("/api/checkins");
}

export async function createCheckin(input: {
  title: string;
  location: string;
  destination?: string;
  stage?: string;
  note?: string;
  coverImage?: string;
  visitedAt: string;
}): Promise<Checkin> {
  return apiRequest<Checkin>("/api/checkins", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export async function updateCheckin(
  id: string,
  input: {
    title?: string;
    location?: string;
    destination?: string;
    stage?: string;
    note?: string;
    coverImage?: string;
    visitedAt?: string;
  }
): Promise<Checkin> {
  return apiRequest<Checkin>(`/api/checkins/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input)
  });
}

export async function deleteCheckin(id: string): Promise<{ ok: boolean }> {
  return apiRequest<{ ok: boolean }>(`/api/checkins/${id}`, {
    method: "DELETE"
  });
}
