import { Injectable } from '@nestjs/common';
import { KycKind, KycStatus, MediaType, OnboardingStatus } from '@prisma/client';
import { PrismaService } from '../../../infra/prisma/prisma.service';
import {
  AvailabilitySlotInput,
  IWorkerRepository,
  UpdateWorkerInput,
  WorkerFull,
  workerInclude,
} from '../application/ports';

const WORKER_ROLE = 'Worker';

@Injectable()
export class PrismaWorkerRepository implements IWorkerRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByUserId(userId: string): Promise<WorkerFull | null> {
    return this.prisma.workerProfile.findUnique({ where: { userId }, include: workerInclude });
  }

  findBySlug(slug: string): Promise<WorkerFull | null> {
    return this.prisma.workerProfile.findUnique({ where: { publicSlug: slug }, include: workerInclude });
  }

  async existsByUserId(userId: string): Promise<boolean> {
    return (await this.prisma.workerProfile.count({ where: { userId } })) > 0;
  }

  async slugExists(slug: string): Promise<boolean> {
    return (await this.prisma.workerProfile.count({ where: { publicSlug: slug } })) > 0;
  }

  async skillExists(skillId: string): Promise<boolean> {
    return (await this.prisma.skill.count({ where: { id: skillId } })) > 0;
  }

  createWorker(
    userId: string,
    data: { headline: string | null; serviceRadiusKm: number; publicSlug: string },
  ): Promise<WorkerFull> {
    return this.prisma.$transaction(async (tx) => {
      const worker = await tx.workerProfile.create({
        data: {
          userId,
          headline: data.headline,
          serviceRadiusKm: data.serviceRadiusKm,
          publicSlug: data.publicSlug,
          onboardingStatus: 'SUBMITTED',
        },
        include: workerInclude,
      });

      // Grant the Worker role (reference data; idempotent).
      const role = await tx.role.findUnique({ where: { name: WORKER_ROLE } });
      if (role) {
        await tx.userRole.upsert({
          where: { userId_roleId: { userId, roleId: role.id } },
          update: {},
          create: { userId, roleId: role.id },
        });
      }

      return worker;
    });
  }

  updateProfile(workerId: string, data: UpdateWorkerInput): Promise<WorkerFull> {
    return this.prisma.workerProfile.update({
      where: { id: workerId },
      data: {
        headline: data.headline,
        bio: data.bio,
        yearsExperience: data.yearsExperience,
        hourlyRate: data.hourlyRate,
        serviceRadiusKm: data.serviceRadiusKm,
        isAvailable: data.isAvailable,
        baseLat: data.baseLat,
        baseLng: data.baseLng,
        languages: data.languages,
      },
      include: workerInclude,
    });
  }

  async upsertKyc(
    workerId: string,
    kind: KycKind,
    data: { status: KycStatus; maskedValue: string | null; providerRef: string | null; verifiedAt: Date | null },
  ): Promise<void> {
    await this.prisma.kycVerification.upsert({
      where: { workerId_kind: { workerId, kind } },
      update: { status: data.status, maskedValue: data.maskedValue, providerRef: data.providerRef, verifiedAt: data.verifiedAt },
      create: {
        workerId,
        kind,
        status: data.status,
        maskedValue: data.maskedValue,
        providerRef: data.providerRef,
        verifiedAt: data.verifiedAt,
      },
    });
  }

  async addSkill(workerId: string, skillId: string): Promise<void> {
    await this.prisma.workerSkill.upsert({
      where: { workerId_skillId: { workerId, skillId } },
      update: {},
      create: { workerId, skillId },
    });
  }

  async setAvailability(workerId: string, slots: AvailabilitySlotInput[]): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.availabilitySlot.deleteMany({ where: { workerId } }),
      this.prisma.availabilitySlot.createMany({
        data: slots.map((s) => ({ workerId, dayOfWeek: s.dayOfWeek, startMin: s.startMin, endMin: s.endMin })),
      }),
    ]);
  }

  async addPortfolio(
    workerId: string,
    data: { mediaKey: string; mediaType: MediaType; caption: string | null },
  ): Promise<{ id: string; mediaKey: string }> {
    const item = await this.prisma.portfolioItem.create({
      data: { workerId, mediaKey: data.mediaKey, mediaType: data.mediaType, caption: data.caption },
    });
    return { id: item.id, mediaKey: item.mediaKey };
  }

  async listByOnboardingStatus(
    status: OnboardingStatus,
    page: number,
    pageSize: number,
  ): Promise<{ items: WorkerFull[]; total: number }> {
    const [items, total] = await Promise.all([
      this.prisma.workerProfile.findMany({
        where: { onboardingStatus: status },
        include: workerInclude,
        orderBy: { createdAt: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.workerProfile.count({ where: { onboardingStatus: status } }),
    ]);
    return { items, total };
  }

  async setOnboardingStatus(workerId: string, status: OnboardingStatus): Promise<WorkerFull | null> {
    const exists = await this.prisma.workerProfile.count({ where: { id: workerId } });
    if (exists === 0) return null;
    return this.prisma.workerProfile.update({
      where: { id: workerId },
      data: { onboardingStatus: status },
      include: workerInclude,
    });
  }
}
