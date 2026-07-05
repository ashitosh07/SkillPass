import { RefreshTokenService } from './refresh-token.service';

const user = {
  id: 'u1',
  phoneE164: '+919876543210',
  email: null,
  displayName: null,
  status: 'ACTIVE',
  roles: [{ role: { name: 'Customer' } }],
};

describe('RefreshTokenService', () => {
  it('rotates the presented refresh token and re-issues an access token', async () => {
    const tokens = {
      hashRefreshToken: jest.fn().mockReturnValue('old-hash'),
      createRefreshToken: jest
        .fn()
        .mockReturnValue({ token: 'new-refresh', tokenHash: 'new-hash', expiresAt: new Date() }),
      createAccessToken: jest.fn().mockReturnValue({ token: 'new-access', expiresAt: new Date() }),
    };
    const users = {
      findByActiveRefreshTokenHash: jest
        .fn()
        .mockResolvedValue({ user, token: { id: 't1', deviceInfo: 'ios-app' } }),
      rotateRefreshToken: jest.fn().mockResolvedValue(undefined),
    };

    const service = new RefreshTokenService(users as any, tokens as any);
    const result = await service.execute({ refreshToken: 'raw-token' });

    expect(users.rotateRefreshToken).toHaveBeenCalledWith(
      't1',
      'u1',
      'new-hash',
      expect.any(Date),
      'ios-app',
    );
    expect(result.accessToken).toBe('new-access');
    expect(result.refreshToken).toBe('new-refresh');
    expect(result.isNewUser).toBe(false);
  });

  it('rejects an unknown/expired/revoked refresh token', async () => {
    const tokens = { hashRefreshToken: jest.fn().mockReturnValue(Buffer.from('x')) };
    const users = { findByActiveRefreshTokenHash: jest.fn().mockResolvedValue(null) };

    const service = new RefreshTokenService(users as any, tokens as any);
    await expect(service.execute({ refreshToken: 'raw-token' })).rejects.toMatchObject({ status: 401 });
  });
});
