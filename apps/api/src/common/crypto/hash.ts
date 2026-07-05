import { createHash } from 'crypto';

/** SHA-256 of a UTF-8 string, hex-encoded. Used to store hashed secrets/codes — never the raw value. */
export function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}
