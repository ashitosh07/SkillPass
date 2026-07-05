import { randomBytes } from 'crypto';

export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return base || 'pro';
}

export function randomSuffix(length = 6): string {
  return randomBytes(12)
    .toString('base64url')
    .replace(/[^a-z0-9]/gi, '')
    .slice(0, length)
    .toLowerCase();
}
