import { Inject, Injectable } from '@nestjs/common';
import { WorkerErrors } from '../workers.errors';
import { PublicWorkerProfile, toPublicProfile } from './contracts';
import { IWorkerRepository, WORKER_REPOSITORY } from './ports';

@Injectable()
export class PublicProfileService {
  constructor(@Inject(WORKER_REPOSITORY) private readonly repo: IWorkerRepository) {}

  async getBySlug(slug: string): Promise<PublicWorkerProfile> {
    const worker = await this.repo.findBySlug(slug);
    if (!worker || worker.deletedAt) {
      throw WorkerErrors.profileNotFound();
    }
    return toPublicProfile(worker);
  }
}
