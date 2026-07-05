import { ExternalProvider, Prisma, RefreshToken, Role } from '@prisma/client';

/** A user loaded together with its role memberships and role names. */
export type UserWithRoles = Prisma.UserGetPayload<{
  include: { roles: { include: { role: true } } };
}>;

// ---------------------------------------------------------------------------
// User repository
// ---------------------------------------------------------------------------
export const USER_REPOSITORY = Symbol('USER_REPOSITORY');

export interface CreateExternalUserInput {
  provider: ExternalProvider;
  providerKey: string;
  email: string | null;
  emailVerified: boolean;
  name: string | null;
  roleId: string;
}

export interface ActiveRefreshToken {
  user: UserWithRoles;
  token: RefreshToken;
}

export interface IUserRepository {
  findByPhone(phoneE164: string): Promise<UserWithRoles | null>;
  findById(id: string): Promise<UserWithRoles | null>;
  findByExternalLogin(provider: ExternalProvider, providerKey: string): Promise<UserWithRoles | null>;
  findByActiveRefreshTokenHash(tokenHash: string): Promise<ActiveRefreshToken | null>;
  getRoleByName(name: string): Promise<Role | null>;
  createPhoneUser(phoneE164: string, roleId: string): Promise<UserWithRoles>;
  createExternalUser(input: CreateExternalUserInput): Promise<UserWithRoles>;
  addRefreshToken(userId: string, tokenHash: string, expiresAt: Date, deviceInfo: string | null): Promise<void>;
  rotateRefreshToken(
    oldTokenId: string,
    userId: string,
    newHash: string,
    expiresAt: Date,
    deviceInfo: string | null,
  ): Promise<void>;
  revokeRefreshToken(tokenId: string): Promise<void>;
  addConsent(userId: string, purpose: string, granted: boolean, policyVersion: string): Promise<void>;
}

// ---------------------------------------------------------------------------
// OTP service
// ---------------------------------------------------------------------------
export const OTP_SERVICE = Symbol('OTP_SERVICE');

export interface OtpChallenge {
  requestId: string;
  expiresInSeconds: number;
  resendInSeconds: number;
}

export interface IOtpService {
  request(phoneE164: string): Promise<OtpChallenge>;
  verify(requestId: string, phoneE164: string, code: string): Promise<void>;
}

// ---------------------------------------------------------------------------
// Token service
// ---------------------------------------------------------------------------
export const TOKEN_SERVICE = Symbol('TOKEN_SERVICE');

export interface AccessToken {
  token: string;
  expiresAt: Date;
}

export interface RefreshTokenValue {
  token: string;
  /** SHA-256 hex digest of the token; only the hash is ever persisted. */
  tokenHash: string;
  expiresAt: Date;
}

export interface AccessTokenSubject {
  id: string;
  phoneE164: string | null;
  roles: string[];
}

export interface ITokenService {
  createAccessToken(subject: AccessTokenSubject): AccessToken;
  createRefreshToken(): RefreshTokenValue;
  hashRefreshToken(token: string): string;
}

// ---------------------------------------------------------------------------
// Google token validator
// ---------------------------------------------------------------------------
export const GOOGLE_VALIDATOR = Symbol('GOOGLE_VALIDATOR');

export interface GoogleUserInfo {
  subject: string;
  email: string | null;
  emailVerified: boolean;
  name: string | null;
}

export interface IGoogleTokenValidator {
  validate(idToken: string): Promise<GoogleUserInfo | null>;
}

// ---------------------------------------------------------------------------
// SMS sender
// ---------------------------------------------------------------------------
export const SMS_SENDER = Symbol('SMS_SENDER');

export interface ISmsSender {
  send(phoneE164: string, message: string): Promise<void>;
}
