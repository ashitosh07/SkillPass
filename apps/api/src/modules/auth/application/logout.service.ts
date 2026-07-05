import { Inject, Injectable } from '@nestjs/common';
import { ITokenService, IUserRepository, TOKEN_SERVICE, USER_REPOSITORY } from './ports';

@Injectable()
export class LogoutService {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: IUserRepository,
    @Inject(TOKEN_SERVICE) private readonly tokens: ITokenService,
  ) {}

  /** Idempotent: an unknown/expired token is a no-op success. */
  async execute(refreshToken: string): Promise<void> {
    const hash = this.tokens.hashRefreshToken(refreshToken);
    const active = await this.users.findByActiveRefreshTokenHash(hash);
    if (active) {
      await this.users.revokeRefreshToken(active.token.id);
    }
  }
}
