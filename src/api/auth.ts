import { clearSession, loadSession, saveSession } from "../auth";
import type { ApiUser, AuthSession } from "../types";
import { saveRememberedAuthEmail } from "../utils/authEmailMemory";
import { ApiError, apiBaseUrl, apiRequest } from "./client";

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput extends LoginInput {
  nickname: string;
  verificationCode: string;
}

export interface ResetPasswordInput {
  email: string;
  verificationCode: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ChangeEmailInput {
  newEmail: string;
  verificationCode: string;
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
  saveRememberedAuthEmail(input.email);
  return session;
}

export async function register(input: RegisterInput) {
  const session = await apiRequest<AuthSession>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(input)
  });
  saveSession(session);
  saveRememberedAuthEmail(input.email);
  return session;
}

export function sendRegisterCode(email: string) {
  return apiRequest<void>("/api/auth/register-code", {
    method: "POST",
    body: JSON.stringify({ email })
  });
}

export function sendPasswordResetCode(email: string) {
  return apiRequest<void>("/api/auth/password-reset-code", {
    method: "POST",
    body: JSON.stringify({ email })
  });
}

export function resetPassword(input: ResetPasswordInput) {
  return apiRequest<void>("/api/auth/reset-password", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export function sendChangeEmailCode(newEmail: string) {
  return apiRequest<void>("/api/auth/change-email-code", {
    method: "POST",
    body: JSON.stringify({ newEmail })
  });
}

export async function changeEmail(input: ChangeEmailInput) {
  const user = await apiRequest<ApiUser>("/api/auth/change-email", {
    method: "POST",
    body: JSON.stringify(input)
  });
  saveRememberedAuthEmail(user.email);
  return user;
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
