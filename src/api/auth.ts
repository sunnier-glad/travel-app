import { clearSession, loadSession, saveSession } from "../auth";
import type { ApiUser, AuthSession } from "../types";
import { ApiError, apiBaseUrl, apiRequest } from "./client";

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput extends LoginInput {
  nickname: string;
}

export interface UpdateMeInput {
  nickname?: string;
  avatar?: string;
  bio?: string;
  birthday?: string;
  hobbies?: string;
}

export async function login(input: LoginInput) {
  const session = await apiRequest<AuthSession>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(input)
  });
  saveSession(session);
  return session;
}

export async function register(input: RegisterInput) {
  const session = await apiRequest<AuthSession>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(input)
  });
  saveSession(session);
  return session;
}

export function getMe() {
  return apiRequest<ApiUser>("/api/me");
}

export function updateMe(input: UpdateMeInput) {
  return apiRequest<ApiUser>("/api/me", {
    method: "PATCH",
    body: JSON.stringify(input)
  });
}

export async function uploadAvatar(file: File) {
  const session = loadSession();
  const formData = new FormData();
  formData.set("avatar", file);

  const response = await fetch(`${apiBaseUrl}/api/me/avatar`, {
    method: "POST",
    headers: {
      ...(session?.token ? { Authorization: `Bearer ${session.token}` } : {})
    },
    body: formData
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) clearSession();
    const message = typeof data?.error === "string" ? data.error : "头像上传失败。";
    throw new ApiError(response.status, message);
  }

  return data as ApiUser;
}
