import { Inject, Injectable } from '@nestjs/common';
import { OnboardingStatus } from '@prisma/client';
import { WorkerErrors } from '../workers.errors';
import { PublicWorkerProfile, toPublicProfile } from './contracts';
import { IWorkerRepository, WORKER_REPOSITORY } from './ports';

@Injectable()
export class PublicProfileService {
  constructor(@Inject(WORKER_REPOSITORY) private readonly repo: IWorkerRepository) {}

  async getBySlug(slug: string): Promise<PublicWorkerProfile> {
    const worker = await this.repo.findBySlug(slug);
    // A worker awaiting KYC review or rejected must not be viewable via their
    // slug either, not just excluded from search — this is a 404, not a 403,
    // so the response doesn't confirm whether a pending/rejected profile exists.
    if (!worker || worker.deletedAt || worker.onboardingStatus !== OnboardingStatus.APPROVED) {
      throw WorkerErrors.profileNotFound();
    }
    return toPublicProfile(worker);
  }
}
