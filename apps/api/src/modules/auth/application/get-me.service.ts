import { Inject, Injectable } from '@nestjs/common';
import { AuthErrors } from '../auth.errors';
import { UserResponse, toUserResponse } from './dto/auth-result';
import { IUserRepository, USER_REPOSITORY } from './ports';

@Injectable()
export class GetMeService {
  constructor(@Inject(USER_REPOSITORY) private readonly users: IUserRepository) {}

  async execute(userId: string): Promise<UserResponse> {
    const user = await this.users.findById(userId);
    if (!user) {
      throw AuthErrors.userNotFound();
    }
    return toUserResponse(user);
  }
}
