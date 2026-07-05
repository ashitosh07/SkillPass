import { JwtService } from '@nestjs/jwt';
import { JwtTokenService } from './jwt-token.service';

const SECRET = 'test-secret-abcdefghijklmnop';

const config = {
  get: (key: string) =>
    (({ 'jwt.accessTtl': 900, 'jwt.accessSecret': SECRET, 'jwt.refreshTtlDays': 30 }) as Record<string, unknown>)[key],
};

describe('JwtTokenService', () => {
  const service = new JwtTokenService(new JwtService({}), config as any);

  it('creates a signed, verifiable access token carrying sub + roles', () => {
    const { token, expiresAt } = service.createAccessToken({
      id: 'u1',
      phoneE164: '+919876543210',
      roles: ['Customer'],
    });

    const decoded = new JwtService({}).verify(token, { secret: SECRET }) as {
      sub: string;
      roles: string[];
    };
    expect(decoded.sub).toBe('u1');
    expect(decoded.roles).toEqual(['Customer']);
    expect(expiresAt.getTime()).toBeGreaterThan(Date.now());
  });

  it('produces a refresh token whose SHA-256 hash is reproducible', () => {
    const refresh = service.createRefreshToken();
    expect(refresh.token).toBeTruthy();
    expect(refresh.tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(service.hashRefreshToken(refresh.token)).toBe(refresh.tokenHash);
  });
});
