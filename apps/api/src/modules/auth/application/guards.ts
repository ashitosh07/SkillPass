import { UserStatus } from '@prisma/client';
import { AuthErrors } from '../auth.errors';
import { UserWithRoles } from './ports';

/** Throws unless the account is active (not suspended/banned). */
export function ensureActive(user: UserWithRoles): void {
  if (user.status !== UserStatus.ACTIVE) {
    throw AuthErrors.userInactive();
  }
}
