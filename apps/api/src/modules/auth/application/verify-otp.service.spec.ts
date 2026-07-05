import { VerifyOtpService } from './verify-otp.service';

function makeUser(overrides: Record<string, unknown> = {}) {
  return {
    id: 'u1',
    phoneE164: '+919876543210',
    phoneVerified: true,
    email: null,
    emailVerified: false,
    displayName: null,
    status: 'ACTIVE',
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
    roles: [{ userId: 'u1', roleId: 'r1', role: { id: 'r1', name: 'Customer' } }],
    ...overrides,
  };
}

function makeTokens() {
  return {
    createAccessToken: jest.fn().mockReturnValue({ token: 'access-token', expiresAt: new Date(Date.now() + 900_000) }),
    createRefreshToken: jest
      .fn()
      .mockReturnValue({ token: 'refresh-token', tokenHash: 'hash', expiresAt: new Date(Date.now() + 1e9) }),
    hashRefreshToken: jest.fn(),
  };
}

describe('VerifyOtpService', () => {
  it('registers a new customer on first verified OTP and issues tokens', async () => {
    const otp = { request: jest.fn(), verify: jest.fn().mockResolvedValue(undefined) };
    const users = {
      findByPhone: jest.fn().mockResolvedValue(null),
      getRoleByName: jest.fn().mockResolvedValue({ id: 'r1', name: 'Customer' }),
      createPhoneUser: jest.fn().mockResolvedValue(makeUser()),
      addRefreshToken: jest.fn().mockResolvedValue(undefined),
    };
    const tokens = makeTokens();

    const service = new VerifyOtpService(otp as any, users as any, tokens as any);
    const result = await service.execute({ requestId: 'req', phone: '+919876543210', code: '123456' });

    expect(otp.verify).toHaveBeenCalledWith('req', '+919876543210', '123456');
    expect(users.createPhoneUser).toHaveBeenCalledWith('+919876543210', 'r1');
    expect(users.addRefreshToken).toHaveBeenCalledTimes(1);
    expect(result.isNewUser).toBe(true);
    expect(result.accessToken).toBe('access-token');
    expect(result.refreshToken).toBe('refresh-token');
    expect(result.user.roles).toEqual(['Customer']);
  });

  it('signs in an existing user without creating a new account', async () => {
    const otp = { request: jest.fn(), verify: jest.fn().mockResolvedValue(undefined) };
    const users = {
      findByPhone: jest.fn().mockResolvedValue(makeUser()),
      getRoleByName: jest.fn(),
      createPhoneUser: jest.fn(),
      addRefreshToken: jest.fn().mockResolvedValue(undefined),
    };

    const service = new VerifyOtpService(otp as any, users as any, makeTokens() as any);
    const result = await service.execute({ requestId: 'req', phone: '+919876543210', code: '123456' });

    expect(users.createPhoneUser).not.toHaveBeenCalled();
    expect(result.isNewUser).toBe(false);
  });

  it('rejects a banned account', async () => {
    const otp = { request: jest.fn(), verify: jest.fn().mockResolvedValue(undefined) };
    const users = {
      findByPhone: jest.fn().mockResolvedValue(makeUser({ status: 'BANNED' })),
      addRefreshToken: jest.fn(),
    };

    const service = new VerifyOtpService(otp as any, users as any, makeTokens() as any);
    await expect(
      service.execute({ requestId: 'req', phone: '+919876543210', code: '123456' }),
    ).rejects.toMatchObject({ status: 403 });
    expect(users.addRefreshToken).not.toHaveBeenCalled();
  });

  it('propagates an invalid-OTP failure and never touches the user store', async () => {
    const otp = { request: jest.fn(), verify: jest.fn().mockRejectedValue(new Error('bad code')) };
    const users = { findByPhone: jest.fn(), addRefreshToken: jest.fn() };

    const service = new VerifyOtpService(otp as any, users as any, makeTokens() as any);
    await expect(
      service.execute({ requestId: 'req', phone: '+919876543210', code: '000000' }),
    ).rejects.toThrow('bad code');
    expect(users.findByPhone).not.toHaveBeenCalled();
  });
});
