import { UserWithRoles } from '../ports';

export interface UserResponse {
  id: string;
  phone: string | null;
  email: string | null;
  displayName: string | null;
  roles: string[];
}

export interface AuthResult {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: Date;
  isNewUser: boolean;
  user: UserResponse;
}

export function rolesOf(user: UserWithRoles): string[] {
  return user.roles.map((membership) => membership.role.name);
}

export function toUserResponse(user: UserWithRoles): UserResponse {
  return {
    id: user.id,
    phone: user.phoneE164,
    email: user.email,
    displayName: user.displayName,
    roles: rolesOf(user),
  };
}
