import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { randomBytes } from 'crypto';
import { sha256Hex } from '../../../common/crypto/hash';
import {
  AccessToken,
  AccessTokenSubject,
  ITokenService,
  RefreshTokenValue,
} from '../application/ports';

@Injectable()
export class JwtTokenService implements ITokenService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  createAccessToken(subject: AccessTokenSubject): AccessToken {
    const ttl = this.config.get<number>('jwt.accessTtl') ?? 900;
    const secret = this.config.get<string>('jwt.accessSecret') ?? 'dev-access-secret-change-me';
    const token = this.jwt.sign(
      { sub: subject.id, roles: subject.roles, phone: subject.phoneE164 ?? undefined },
      { secret, expiresIn: ttl },
    );
    return { token, expiresAt: new Date(Date.now() + ttl * 1000) };
  }

  createRefreshToken(): RefreshTokenValue {
    const raw = randomBytes(32).toString('base64url');
    const days = this.config.get<number>('jwt.refreshTtlDays') ?? 30;
    return {
      token: raw,
      tokenHash: this.hashRefreshToken(raw),
      expiresAt: new Date(Date.now() + days * 24 * 60 * 60 * 1000),
    };
  }

  hashRefreshToken(token: string): string {
    return sha256Hex(token);
  }
}
