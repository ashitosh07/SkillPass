import { Inject, Injectable } from '@nestjs/common';
import { OnboardingStatus } from '@prisma/client';
import { WorkerErrors } from '../workers.errors';
import { MyWorkerProfile, toMyProfile } from './contracts';
import { IWorkerRepository, WORKER_REPOSITORY } from './ports';

export interface ApprovalOutcome {
  workerId: string;
  userId: string;
  slug: string | null;
}

/** Admin-facing operations on worker onboarding. Consumed by the admin module. */
@Injectable()
export class WorkerApprovalService {
  constructor(@Inject(WORKER_REPOSITORY) private readonly repo: IWorkerRepository) {}

  async listByStatus(status: OnboardingStatus): Promise<MyWorkerProfile[]> {
    return (await this.repo.listByOnboardingStatus(status)).map(toMyProfile);
  }

  async approve(workerId: string): Promise<ApprovalOutcome> {
    const worker = await this.repo.setOnboardingStatus(workerId, OnboardingStatus.APPROVED);
    if (!worker) throw WorkerErrors.notAWorker();
    return { workerId: worker.id, userId: worker.userId, slug: worker.publicSlug };
  }

  async reject(workerId: string): Promise<ApprovalOutcome> {
    const worker = await this.repo.setOnboardingStatus(workerId, OnboardingStatus.REJECTED);
    if (!worker) throw WorkerErrors.notAWorker();
    return { workerId: worker.id, userId: worker.userId, slug: worker.publicSlug };
  }
}
