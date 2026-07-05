import { KycKind, KycStatus, MediaType, OnboardingStatus, Prisma } from '@prisma/client';

export const workerInclude = {
  user: true,
  skills: { include: { skill: { include: { category: true } } } },
  kyc: true,
  portfolio: true,
  certificates: true,
  availability: true,
} satisfies Prisma.WorkerProfileInclude;

export type WorkerFull = Prisma.WorkerProfileGetPayload<{ include: typeof workerInclude }>;

export interface UpdateWorkerInput {
  headline?: string;
  bio?: string;
  yearsExperience?: number;
  hourlyRate?: number;
  serviceRadiusKm?: number;
  isAvailable?: boolean;
  baseLat?: number;
  baseLng?: number;
  languages?: string[];
}

export interface AvailabilitySlotInput {
  dayOfWeek: number;
  startMin: number;
  endMin: number;
}

export const WORKER_REPOSITORY = Symbol('WORKER_REPOSITORY');

export interface IWorkerRepository {
  findByUserId(userId: string): Promise<WorkerFull | null>;
  findBySlug(slug: string): Promise<WorkerFull | null>;
  existsByUserId(userId: string): Promise<boolean>;
  slugExists(slug: string): Promise<boolean>;
  skillExists(skillId: string): Promise<boolean>;
  createWorker(
    userId: string,
    data: { headline: string | null; serviceRadiusKm: number; publicSlug: string },
  ): Promise<WorkerFull>;
  updateProfile(workerId: string, data: UpdateWorkerInput): Promise<WorkerFull>;
  upsertKyc(
    workerId: string,
    kind: KycKind,
    data: { status: KycStatus; maskedValue: string | null; providerRef: string | null; verifiedAt: Date | null },
  ): Promise<void>;
  addSkill(workerId: string, skillId: string): Promise<void>;
  setAvailability(workerId: string, slots: AvailabilitySlotInput[]): Promise<void>;
  addPortfolio(
    workerId: string,
    data: { mediaKey: string; mediaType: MediaType; caption: string | null },
  ): Promise<{ id: string; mediaKey: string }>;

  // --- admin ---
  listByOnboardingStatus(
    status: OnboardingStatus,
    page: number,
    pageSize: number,
  ): Promise<{ items: WorkerFull[]; total: number }>;
  setOnboardingStatus(workerId: string, status: OnboardingStatus): Promise<WorkerFull | null>;
}

// --- KYC provider ---
export const KYC_PROVIDER = Symbol('KYC_PROVIDER');

export interface KycResult {
  status: KycStatus;
  maskedValue: string | null;
  providerRef: string;
}

export interface IKycProvider {
  verify(kind: KycKind, value: string): Promise<KycResult>;
}
