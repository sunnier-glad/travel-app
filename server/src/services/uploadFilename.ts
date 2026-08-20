import { randomUUID } from "node:crypto";
import path from "node:path";

const extensionByType: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp"
};

export function buildUploadFilename(userId: string, mimetype: string, originalname: string) {
  const safeUserId = userId || "user";
  const extension = extensionByType[mimetype] ?? path.extname(originalname) ?? "";
  return `${safeUserId}-${Date.now()}-${randomUUID()}${extension}`;
}
