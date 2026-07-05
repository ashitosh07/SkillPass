import { AuthResult, rolesOf, toUserResponse } from './dto/auth-result';
import { ITokenService, IUserRepository, UserWithRoles } from './ports';

/**
 * Mints an access token and a stored (hashed) refresh token for a user.
 * Shared by the OTP and Google sign-in flows.
 */
export async function issueAuth(
  tokens: ITokenService,
  users: IUserRepository,
  user: UserWithRoles,
  deviceInfo: string | null,
  isNewUser: boolean,
): Promise<AuthResult> {
  const roles = rolesOf(user);
  const access = tokens.createAccessToken({ id: user.id, phoneE164: user.phoneE164, roles });
  const refresh = tokens.createRefreshToken();

  await users.addRefreshToken(user.id, refresh.tokenHash, refresh.expiresAt, deviceInfo);

  return {
    accessToken: access.token,
    refreshToken: refresh.token,
    accessTokenExpiresAt: access.expiresAt,
    isNewUser,
    user: toUserResponse(user),
  };
}
