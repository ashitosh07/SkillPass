import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import Redis from 'ioredis';
import { AttemptLimitedCodeService } from '../../../infra/redis/attempt-limited-code.service';
import { REDIS } from '../../../infra/redis/redis.module';
import { AuthErrors } from '../auth.errors';
import { IOtpService, ISmsSender, OtpChallenge, SMS_SENDER } from '../application/ports';

/**
 * Redis-backed OTP: per-phone request rate limiting on top of the shared
 * attempt-limited code store (hashed codes, TTL, per-code lockout).
 */
@Injectable()
export class RedisOtpService implements IOtpService {
  constructor(
    @Inject(REDIS) private readonly redis: Redis,
    @Inject(SMS_SENDER) private readonly sms: ISmsSender,
    private readonly codes: AttemptLimitedCodeService,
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
    const requestId = randomUUID();

    // The phone is bound into the key so a code can only ever verify for the
    // phone it was issued to, even though the client also passes it explicitly.
    const code = await this.codes.issue(this.key(requestId, phoneE164), length, ttl);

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
    const maxAttempts = this.config.get<number>('otp.maxAttempts') ?? 5;
    const result = await this.codes.verify(this.key(requestId, phoneE164), code, maxAttempts);

    if (result === 'too_many_attempts') throw AuthErrors.otpTooManyAttempts();
    if (result !== 'ok') throw AuthErrors.otpInvalid();
  }

  private key(requestId: string, phoneE164: string): string {
    return `otp:${requestId}:${phoneE164}`;
  }
}
