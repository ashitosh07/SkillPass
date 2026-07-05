import { Inject, Injectable } from '@nestjs/common';
import { AuthErrors } from '../auth.errors';
import { IUserRepository, USER_REPOSITORY } from './ports';

export interface RecordConsentInput {
  userId: string;
  purpose: string;
  granted: boolean;
  policyVersion: string;
}

@Injectable()
export class RecordConsentService {
  constructor(@Inject(USER_REPOSITORY) private readonly users: IUserRepository) {}

  async execute(input: RecordConsentInput): Promise<void> {
    const user = await this.users.findById(input.userId);
    if (!user) {
      throw AuthErrors.userNotFound();
    }
    await this.users.addConsent(input.userId, input.purpose, input.granted, input.policyVersion);
  }
}
