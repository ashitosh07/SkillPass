import { Inject, Injectable } from '@nestjs/common';
import { randomInt } from 'crypto';
import Redis from 'ioredis';
import { sha256Hex } from '../../common/crypto/hash';
import { REDIS } from './redis.token';

export type CodeVerifyResult = 'ok' | 'invalid_code' | 'too_many_attempts' | 'not_found';

interface CodeRecord {
  codeHash: string;
  attempts: number;
}

/**
 * A hashed, TTL'd, attempt-limited numeric code stored in Redis — the shared
 * primitive behind every "prove you have the code" flow in the app (phone
 * login OTP, booking start-OTP), so each one gets the same lockout guarantee
 * instead of being hand-rolled per call site.
 */
@Injectable()
export class AttemptLimitedCodeService {
  constructor(@Inject(REDIS) private readonly redis: Redis) {}

  /** Generates a code, stores only its hash under `key` with a TTL, and returns the raw code to deliver. */
  async issue(key: string, codeLength: number, ttlSeconds: number): Promise<string> {
    const code = this.generateCode(codeLength);
    const record: CodeRecord = { codeHash: sha256Hex(code), attempts: 0 };
    await this.redis.set(key, JSON.stringify(record), 'EX', ttlSeconds);
    return code;
  }

  /** Verifies `code` against whatever was issued for `key`, tracking attempts and locking out at `maxAttempts`. */
  async verify(key: string, code: string, maxAttempts: number): Promise<CodeVerifyResult> {
    const raw = await this.redis.get(key);
    if (!raw) return 'not_found';

    const record = JSON.parse(raw) as CodeRecord;
    if (record.attempts >= maxAttempts) {
      await this.redis.del(key);
      return 'too_many_attempts';
    }

    if (record.codeHash !== sha256Hex(code)) {
      record.attempts += 1;
      const remainingTtl = await this.redis.ttl(key);
      await this.redis.set(key, JSON.stringify(record), 'EX', Math.max(remainingTtl, 1));
      return 'invalid_code';
    }

    await this.redis.del(key);
    return 'ok';
  }

  async discard(key: string): Promise<void> {
    await this.redis.del(key);
  }

  private generateCode(length: number): string {
    let code = '';
    for (let i = 0; i < length; i += 1) {
      code += randomInt(0, 10).toString();
    }
    return code;
  }
}
