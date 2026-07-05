import { Inject, Injectable } from '@nestjs/common';
import { AuthErrors } from '../auth.errors';
import { RoleNames } from '../domain/roles';
import { AuthResult } from './dto/auth-result';
import { ensureActive } from './guards';
import { issueAuth } from './issue-auth';
import {
  IOtpService,
  ITokenService,
  IUserRepository,
  OTP_SERVICE,
  TOKEN_SERVICE,
  USER_REPOSITORY,
} from './ports';

export interface VerifyOtpInput {
  requestId: string;
  phone: string;
  code: string;
  deviceInfo?: string;
}

@Injectable()
export class VerifyOtpService {
  constructor(
    @Inject(OTP_SERVICE) private readonly otp: IOtpService,
    @Inject(USER_REPOSITORY) private readonly users: IUserRepository,
    @Inject(TOKEN_SERVICE) private readonly tokens: ITokenService,
  ) {}

  async execute(input: VerifyOtpInput): Promise<AuthResult> {
    await this.otp.verify(input.requestId, input.phone, input.code);

    let user = await this.users.findByPhone(input.phone);
    let isNewUser = false;

    if (!user) {
      const role = await this.users.getRoleByName(RoleNames.Customer);
      if (!role) {
        throw AuthErrors.roleNotConfigured();
      }
      user = await this.users.createPhoneUser(input.phone, role.id);
      isNewUser = true;
    }

    ensureActive(user);
    return issueAuth(this.tokens, this.users, user, input.deviceInfo ?? null, isNewUser);
  }
}
