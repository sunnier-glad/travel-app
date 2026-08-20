import { HttpError } from "../middleware/error.js";

export const CHANGE_EMAIL_VERIFICATION_PURPOSE = "change-email";

export function assertChangeEmailIsAllowed({
  currentEmail,
  newEmail,
  existingUserId,
  currentUserId
}: {
  currentEmail: string;
  newEmail: string;
  existingUserId?: string | null;
  currentUserId: string;
}) {
  if (currentEmail === newEmail) {
    throw new HttpError(400, "新邮箱不能和当前邮箱相同。");
  }

  if (existingUserId && existingUserId !== currentUserId) {
    throw new HttpError(409, "该邮箱已被注册。");
  }
}
