/**
 * Phone normalization for Indian numbers (business contact numbers — not used for sign-in)
 * Accepts: 9876543210, +919876543210, 919876543210, with spaces/dashes
 * Returns canonical +91XXXXXXXXXX or null if invalid
 */
export function normalizePhone(input: string): string | null {
  if (!input) return null;
  const digits = input.replace(/\D/g, "");
  // 10 digits starting 6-9 -> add 91
  if (/^[6-9]\d{9}$/.test(digits)) {
    return `+91${digits}`;
  }
  // 12 digits starting 91 and next digit 6-9 (e.g. 919876543210)
  if (/^91[6-9]\d{9}$/.test(digits) && digits.length === 12) {
    return `+${digits}`;
  }
  // 13 digits with leading +? Already stripped, so 12 is max; handle +91 case via digits already
  // If input had + and we stripped, 12-digit case covers it
  return null;
}

export function isValidPhone(input: string): boolean {
  return normalizePhone(input) !== null;
}
