import { Injectable } from '@nestjs/common';
import { ExternalProvider, Role } from '@prisma/client';
import { PrismaService } from '../../../infra/prisma/prisma.service';
import {
  ActiveRefreshToken,
  CreateExternalUserInput,
  IUserRepository,
  UserWithRoles,
} from '../application/ports';

const withRoles = { roles: { include: { role: true } } } as const;

@Injectable()
export class PrismaUserRepository implements IUserRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByPhone(phoneE164: string): Promise<UserWithRoles | null> {
    return this.prisma.user.findUnique({ where: { phoneE164 }, include: withRoles });
  }

  findById(id: string): Promise<UserWithRoles | null> {
    return this.prisma.user.findUnique({ where: { id }, include: withRoles });
  }

  async findByExternalLogin(
    provider: ExternalProvider,
    providerKey: string,
  ): Promise<UserWithRoles | null> {
    const link = await this.prisma.externalLogin.findUnique({
      where: { provider_providerKey: { provider, providerKey } },
      include: { user: { include: withRoles } },
    });
    return link?.user ?? null;
  }

  getRoleByName(name: string): Promise<Role | null> {
    return this.prisma.role.findUnique({ where: { name } });
  }

  createPhoneUser(phoneE164: string, roleId: string): Promise<UserWithRoles> {
    return this.prisma.user.create({
      data: {
        phoneE164,
        phoneVerified: true,
        roles: { create: { roleId } },
      },
      include: withRoles,
    });
  }

  createExternalUser(input: CreateExternalUserInput): Promise<UserWithRoles> {
    return this.prisma.user.create({
      data: {
        email: input.email,
        emailVerified: input.emailVerified,
        displayName: input.name,
        roles: { create: { roleId: input.roleId } },
        externalLogins: { create: { provider: input.provider, providerKey: input.providerKey } },
      },
      include: withRoles,
    });
  }

  async addRefreshToken(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
    deviceInfo: string | null,
  ): Promise<void> {
    await this.prisma.refreshToken.create({ data: { userId, tokenHash, expiresAt, deviceInfo } });
  }

  async findByActiveRefreshTokenHash(tokenHash: string): Promise<ActiveRefreshToken | null> {
    const record = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: { include: withRoles } },
    });
    if (!record || record.revokedAt || record.expiresAt <= new Date()) {
      return null;
    }
    const { user, ...token } = record;
    return { user, token };
  }

  async rotateRefreshToken(
    oldTokenId: string,
    userId: string,
    newHash: string,
    expiresAt: Date,
    deviceInfo: string | null,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const replacement = await tx.refreshToken.create({
        data: { userId, tokenHash: newHash, expiresAt, deviceInfo },
      });
      await tx.refreshToken.update({
        where: { id: oldTokenId },
        data: { revokedAt: new Date(), replacedById: replacement.id },
      });
    });
  }

  async revokeRefreshToken(tokenId: string): Promise<void> {
    await this.prisma.refreshToken.update({
      where: { id: tokenId },
      data: { revokedAt: new Date() },
    });
  }

  async addConsent(
    userId: string,
    purpose: string,
    granted: boolean,
    policyVersion: string,
  ): Promise<void> {
    await this.prisma.consentRecord.create({ data: { userId, purpose, granted, policyVersion } });
  }
}
