import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomInt, randomUUID } from 'crypto';
import Redis from 'ioredis';
import { REDIS } from '../../../infra/redis/redis.module';
import { AuthErrors } from '../auth.errors';
import { IOtpService, ISmsSender, OtpChallenge, SMS_SENDER } from '../application/ports';

interface OtpRecord {
  phone: string;
  codeHash: string;
  attempts: number;
}

/**
 * Redis-backed OTP: per-phone request rate limiting, single-use codes with TTL,
 * hashed code storage, and per-code attempt lockout.
 */
@Injectable()
export class RedisOtpService implements IOtpService {
  constructor(
    @Inject(REDIS) private readonly redis: Redis,
    @Inject(SMS_SENDER) private readonly sms: ISmsSender,
    private readonly config: ConfigService,
  ) {}

  async request(phoneE164: string): Promise<OtpChallenge> {
    const perWindow = this.config.get<number>('otp.requestsPerWindow') ?? 3;
    const windowSeconds = this.config.get<number>('otp.windowSeconds') ?? 600;

    const rateKey = `otp:rl:${phoneE164}`;
    const count = await this.redis.incr(rateKey);
    if (count === 1) {
      await this.redis.expire(rateKey, windowSeconds);
    }
    if (count > perWindow) {
      throw AuthErrors.otpTooManyRequests();
    }

    const ttl = this.config.get<number>('otp.ttlSeconds') ?? 300;
    const length = this.config.get<number>('otp.length') ?? 6;
    const code = this.generateCode(length);
    const requestId = randomUUID();

    const record: OtpRecord = { phone: phoneE164, codeHash: this.hash(code), attempts: 0 };
    await this.redis.set(`otp:${requestId}`, JSON.stringify(record), 'EX', ttl);

    await this.sms.send(
      phoneE164,
      `Your SkillPass verification code is ${code}. It expires in ${Math.floor(ttl / 60)} minutes.`,
    );

    return {
      requestId,
      expiresInSeconds: ttl,
      resendInSeconds: this.config.get<number>('otp.resendSeconds') ?? 30,
    };
  }

  async verify(requestId: string, phoneE164: string, code: string): Promise<void> {
    const key = `otp:${requestId}`;
    const raw = await this.redis.get(key);
    if (!raw) {
      throw AuthErrors.otpInvalid();
    }

    const record = JSON.parse(raw) as OtpRecord;
    const maxAttempts = this.config.get<number>('otp.maxAttempts') ?? 5;

    if (record.phone !== phoneE164) {
      throw AuthErrors.otpInvalid();
    }
    if (record.attempts >= maxAttempts) {
      await this.redis.del(key);
      throw AuthErrors.otpTooManyAttempts();
    }
    if (record.codeHash !== this.hash(code)) {
      record.attempts += 1;
      const remaining = await this.redis.ttl(key);
      await this.redis.set(key, JSON.stringify(record), 'EX', Math.max(remaining, 1));
      throw AuthErrors.otpInvalid();
    }

    await this.redis.del(key);
  }

  private generateCode(length: number): string {
    let code = '';
    for (let i = 0; i < length; i += 1) {
      code += randomInt(0, 10).toString();
    }
    return code;
  }

  private hash(value: string): string {
    return createHash('sha256').update(value).digest('hex');
  }
}
