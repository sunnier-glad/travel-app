import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  nickname: z.string().min(1).max(30),
  verificationCode: z.string().regex(/^\d{6}$/)
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

export const sendRegisterCodeSchema = z.object({
  email: z.string().email()
});

export const sendResetPasswordCodeSchema = z.object({
  email: z.string().email()
});

export const resetPasswordSchema = z
  .object({
    email: z.string().email(),
    verificationCode: z.string().regex(/^\d{6}$/),
    newPassword: z.string().min(6),
    confirmPassword: z.string().min(6)
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    message: "两次输入的密码不一致。",
    path: ["confirmPassword"]
  });

export const sendChangeEmailCodeSchema = z.object({
  newEmail: z.string().email()
});

export const changeEmailSchema = z.object({
  newEmail: z.string().email(),
  verificationCode: z.string().regex(/^\d{6}$/)
});

export const updateMeSchema = z.object({
  nickname: z.string().min(1).max(30).optional(),
  avatar: z.string().url().or(z.literal("")).optional(),
  bio: z.string().max(160).optional(),
  birthday: z.string().max(20).optional(),
  hobbies: z.string().max(190).optional()
});
