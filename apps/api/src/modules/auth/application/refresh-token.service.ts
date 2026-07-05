import { Inject, Injectable } from '@nestjs/common';
import { AuthErrors } from '../auth.errors';
import { AuthResult, rolesOf, toUserResponse } from './dto/auth-result';
import { ensureActive } from './guards';
import { ITokenService, IUserRepository, TOKEN_SERVICE, USER_REPOSITORY } from './ports';

export interface RefreshInput {
  refreshToken: string;
  deviceInfo?: string;
}

@Injectable()
export class RefreshTokenService {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: IUserRepository,
    @Inject(TOKEN_SERVICE) private readonly tokens: ITokenService,
  ) {}

  async execute(input: RefreshInput): Promise<AuthResult> {
    const hash = this.tokens.hashRefreshToken(input.refreshToken);
    const active = await this.users.findByActiveRefreshTokenHash(hash);
    if (!active) {
      throw AuthErrors.invalidRefresh();
    }

    ensureActive(active.user);

    const refresh = this.tokens.createRefreshToken();
    await this.users.rotateRefreshToken(
      active.token.id,
      active.user.id,
      refresh.tokenHash,
      refresh.expiresAt,
      active.token.deviceInfo ?? input.deviceInfo ?? null,
    );

    const roles = rolesOf(active.user);
    const access = this.tokens.createAccessToken({
      id: active.user.id,
      phoneE164: active.user.phoneE164,
      roles,
    });

    return {
      accessToken: access.token,
      refreshToken: refresh.token,
      accessTokenExpiresAt: access.expiresAt,
      isNewUser: false,
      user: toUserResponse(active.user),
    };
  }
}
