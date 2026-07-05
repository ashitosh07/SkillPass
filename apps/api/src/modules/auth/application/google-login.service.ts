import { Inject, Injectable } from '@nestjs/common';
import { ExternalProvider } from '@prisma/client';
import { AuthErrors } from '../auth.errors';
import { RoleNames } from '../domain/roles';
import { AuthResult } from './dto/auth-result';
import { ensureActive } from './guards';
import { issueAuth } from './issue-auth';
import {
  GOOGLE_VALIDATOR,
  IGoogleTokenValidator,
  ITokenService,
  IUserRepository,
  TOKEN_SERVICE,
  USER_REPOSITORY,
} from './ports';

export interface GoogleLoginInput {
  idToken: string;
  deviceInfo?: string;
}

@Injectable()
export class GoogleLoginService {
  constructor(
    @Inject(GOOGLE_VALIDATOR) private readonly google: IGoogleTokenValidator,
    @Inject(USER_REPOSITORY) private readonly users: IUserRepository,
    @Inject(TOKEN_SERVICE) private readonly tokens: ITokenService,
  ) {}

  async execute(input: GoogleLoginInput): Promise<AuthResult> {
    const profile = await this.google.validate(input.idToken);
    if (!profile) {
      throw AuthErrors.invalidGoogleToken();
    }

    let user = await this.users.findByExternalLogin(ExternalProvider.GOOGLE, profile.subject);
    let isNewUser = false;

    if (!user) {
      const role = await this.users.getRoleByName(RoleNames.Customer);
      if (!role) {
        throw AuthErrors.roleNotConfigured();
      }
      user = await this.users.createExternalUser({
        provider: ExternalProvider.GOOGLE,
        providerKey: profile.subject,
        email: profile.email,
        emailVerified: profile.emailVerified,
        name: profile.name,
        roleId: role.id,
      });
      isNewUser = true;
    }

    ensureActive(user);
    return issueAuth(this.tokens, this.users, user, input.deviceInfo ?? null, isNewUser);
  }
}
