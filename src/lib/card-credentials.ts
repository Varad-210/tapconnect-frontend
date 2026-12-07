import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";

export function createPublicCode() {
  return randomBytes(9).toString("base64url");
}

export function createActivationCode() {
  return randomBytes(24).toString("hex").toUpperCase();
}

export function createEditingPin() {
  return String(randomInt(0, 10_000)).padStart(4, "0");
}

export function hashActivationCode(code: string) {
  return createHash("sha256").update(code.trim().toUpperCase()).digest("hex");
}

export function activationCodeMatches(code: string, storedHash: string) {
  const candidate = Buffer.from(hashActivationCode(code), "hex");
  const stored = Buffer.from(storedHash, "hex");
  return candidate.length === stored.length && timingSafeEqual(candidate, stored);
}

export function hashEditingPin(pin: string) {
  return bcrypt.hash(pin, 10);
}

export function editingPinMatches(pin: string, storedHash: string) {
  return bcrypt.compare(pin, storedHash);
}

export function safeHttpUrl(value?: string | null) {
  if (!value?.trim()) return null;
  try {
    const parsed = new URL(value.trim());
    return ["http:", "https:"].includes(parsed.protocol) ? parsed.toString() : null;
  } catch {
    return null;
  }
}
