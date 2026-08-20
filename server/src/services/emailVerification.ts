export const EMAIL_VERIFICATION_EXPIRES_MINUTES = 10;

export function generateVerificationCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function normalizeVerificationEmail(email: string) {
  return email.trim().toLowerCase();
}

export function buildVerificationExpiry(now = new Date()) {
  return new Date(now.getTime() + EMAIL_VERIFICATION_EXPIRES_MINUTES * 60_000);
}

export function isVerificationExpired(expiresAt: Date, now = new Date()) {
  return now.getTime() > expiresAt.getTime();
}
