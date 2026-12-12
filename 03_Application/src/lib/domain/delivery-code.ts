import { randomInt, timingSafeEqual } from "node:crypto";
import { LIMITS } from "./types";

/** FR-10: 6 haneli, tek kullanımlık teslim kodu. */

export const DELIVERY_CODE_PATTERN = /^\d{6}$/;

export function generateDeliveryCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

export interface DeliveryCodeState {
  code: string;
  failedAttempts: number;
  used: boolean;
}

export type CodeCheck =
  | { result: "ACCEPTED" }
  | { result: "USED" }
  | { result: "LOCKED" }
  | { result: "REJECTED"; failedAttempts: number; remainingAttempts: number; nowLocked: boolean };

export function verifyDeliveryCode(state: DeliveryCodeState, input: string): CodeCheck {
  if (state.used) return { result: "USED" };
  if (state.failedAttempts >= LIMITS.deliveryCodeAttempts) return { result: "LOCKED" };
  const matches = DELIVERY_CODE_PATTERN.test(input) && timingSafeEqual(Buffer.from(input), Buffer.from(state.code));
  if (matches) return { result: "ACCEPTED" };
  const failedAttempts = state.failedAttempts + 1;
  const remainingAttempts = LIMITS.deliveryCodeAttempts - failedAttempts;
  return { result: "REJECTED", failedAttempts, remainingAttempts, nowLocked: remainingAttempts === 0 };
}

export type CodeRenewal = { allowed: true; code: string } | { allowed: false; reason: string };

/** CR-01: yalnız kilitlenmiş kod, sınırlı sayıda yenilenir; yeni kod eskisinden farklıdır. */
export function renewCode(state: { code: string; failedAttempts: number; renewals: number }): CodeRenewal {
  if (state.failedAttempts < LIMITS.deliveryCodeAttempts) return { allowed: false, reason: "Teslim kodu kilitli değil; yenilemeye gerek yok." };
  if (state.renewals >= LIMITS.deliveryCodeRenewals) {
    return { allowed: false, reason: "Teslim kodu yenileme hakkı doldu. Yöneticiyle iletişime geçin." };
  }
  let code = generateDeliveryCode();
  while (code === state.code) code = generateDeliveryCode();
  return { allowed: true, code };
}
