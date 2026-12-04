/** Normalize a numeric code from typing, paste or platform one-time-code suggestions. */
export function normalizeOtpCode(value: string, length: number): string {
  if (!Number.isInteger(length) || length < 1 || length > 12) throw new RangeError("OTP length must be 1–12");
  return value.normalize("NFKC").replace(/[^0-9]/g, "").slice(0, length);
}
