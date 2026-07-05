import { randomBytes } from 'crypto';

// Crockford-ish alphabet: no I/O/0/1 to avoid human confusion.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Human-friendly booking reference, e.g. SP-8F3K2Q. */
export function generateBookingCode(): string {
  const bytes = randomBytes(6);
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return `SP-${code}`;
}
