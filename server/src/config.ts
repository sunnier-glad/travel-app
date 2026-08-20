import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(16),
  PORT: z.coerce.number().default(3001),
  CORS_ORIGIN: z
    .string()
    .default(
      "http://localhost,http://localhost:5173,http://127.0.0.1:5173,https://localhost,capacitor://localhost,ionic://localhost"
    ),
  DASHSCOPE_API_KEY: z.string().optional(),
  DASHSCOPE_MODEL: z.string().min(1).default("qwen-plus"),
  GEMINI_API_KEY: z.string().optional(),
  APP_LATEST_VERSION_CODE: z.coerce.number().int().positive().default(1),
  APP_LATEST_VERSION_NAME: z.string().min(1).default("1.0"),
  APP_MIN_SUPPORTED_VERSION_CODE: z.coerce.number().int().positive().default(1),
  APP_FORCE_UPDATE: z
    .string()
    .default("false")
    .transform((value) => value.toLowerCase() === "true"),
  APP_APK_URL: z.string().url().default("http://localhost:3001/downloads/xintu-1.0.apk"),
  APP_RELEASE_NOTES: z.string().default("本地开发版本"),
  APP_PUBLISHED_AT: z.string().datetime().default("2026-05-24T00:00:00.000Z"),
  SMTP_HOST: z.string().default("smtp.qq.com"),
  SMTP_PORT: z.coerce.number().int().positive().default(465),
  SMTP_SECURE: z
    .string()
    .default("true")
    .transform((value) => value.toLowerCase() === "true"),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().email().optional()
});

export const config = envSchema.parse(process.env);

export const corsOrigins = config.CORS_ORIGIN.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

export function isAllowedCorsOrigin(origin?: string) {
  if (!origin) return true;
  if (corsOrigins.includes(origin)) return true;

  try {
    const url = new URL(origin);
    const isLocalHost = url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "::1";
    const port = Number(url.port);
    return url.protocol === "http:" && isLocalHost && port >= 5173 && port <= 5199;
  } catch {
    return false;
  }
}

export const appUpdateConfig = {
  latestVersionCode: config.APP_LATEST_VERSION_CODE,
  latestVersionName: config.APP_LATEST_VERSION_NAME,
  minSupportedVersionCode: config.APP_MIN_SUPPORTED_VERSION_CODE,
  forceUpdate: config.APP_FORCE_UPDATE,
  apkUrl: config.APP_APK_URL,
  releaseNotes: config.APP_RELEASE_NOTES.split("|")
    .map((note) => note.trim())
    .filter(Boolean),
  publishedAt: config.APP_PUBLISHED_AT
};
