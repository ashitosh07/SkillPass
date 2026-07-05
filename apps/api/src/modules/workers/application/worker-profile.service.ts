import { Inject, Injectable } from '@nestjs/common';
import { MediaType } from '@prisma/client';
import { WorkerErrors } from '../workers.errors';
import { KycView, MyWorkerProfile, toKycView, toMyProfile } from './contracts';
import {
  AvailabilitySlotInput,
  IWorkerRepository,
  UpdateWorkerInput,
  WORKER_REPOSITORY,
  WorkerFull,
} from './ports';

@Injectable()
export class WorkerProfileService {
  constructor(@Inject(WORKER_REPOSITORY) private readonly repo: IWorkerRepository) {}

  private async requireWorker(userId: string): Promise<WorkerFull> {
    const worker = await this.repo.findByUserId(userId);
    if (!worker) {
      throw WorkerErrors.notAWorker();
    }
    return worker;
  }

  async getMine(userId: string): Promise<MyWorkerProfile> {
    return toMyProfile(await this.requireWorker(userId));
  }

  async updateProfile(userId: string, input: UpdateWorkerInput): Promise<MyWorkerProfile> {
    const worker = await this.requireWorker(userId);
    return toMyProfile(await this.repo.updateProfile(worker.id, input));
  }

  async listMyKyc(userId: string): Promise<KycView[]> {
    const worker = await this.requireWorker(userId);
    return worker.kyc.map(toKycView);
  }

  async addSkill(userId: string, skillId: string): Promise<MyWorkerProfile> {
    const worker = await this.requireWorker(userId);
    if (!(await this.repo.skillExists(skillId))) {
      throw WorkerErrors.skillNotFound();
    }
    await this.repo.addSkill(worker.id, skillId);
    return toMyProfile(await this.requireWorker(userId));
  }

  async setAvailability(userId: string, slots: AvailabilitySlotInput[]): Promise<{ count: number }> {
    const worker = await this.requireWorker(userId);
    await this.repo.setAvailability(worker.id, slots);
    return { count: slots.length };
  }

  async addPortfolio(
    userId: string,
    data: { mediaKey: string; mediaType?: MediaType; caption?: string },
  ): Promise<{ id: string; mediaKey: string }> {
    const worker = await this.requireWorker(userId);
    return this.repo.addPortfolio(worker.id, {
      mediaKey: data.mediaKey,
      mediaType: data.mediaType ?? MediaType.IMAGE,
      caption: data.caption ?? null,
    });
  }
}
