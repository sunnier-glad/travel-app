import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  nickname: z.string().min(1).max(30)
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

export const updateMeSchema = z.object({
  nickname: z.string().min(1).max(30).optional(),
  avatar: z.string().url().or(z.literal("")).optional(),
  bio: z.string().max(160).optional(),
  birthday: z.string().max(20).optional(),
  hobbies: z.string().max(190).optional()
});
