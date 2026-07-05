import { Inject, Injectable } from '@nestjs/common';
import { WorkerErrors } from '../workers.errors';
import { MyWorkerProfile, toMyProfile } from './contracts';
import { IWorkerRepository, WORKER_REPOSITORY } from './ports';
import { randomSuffix, slugify } from './slug';

export interface RegisterWorkerInput {
  headline?: string;
  serviceRadiusKm?: number;
}

@Injectable()
export class RegisterWorkerService {
  constructor(@Inject(WORKER_REPOSITORY) private readonly repo: IWorkerRepository) {}

  async execute(userId: string, input: RegisterWorkerInput): Promise<MyWorkerProfile> {
    if (await this.repo.existsByUserId(userId)) {
      throw WorkerErrors.alreadyRegistered();
    }

    const slug = await this.generateUniqueSlug(input.headline ?? 'pro');

    const worker = await this.repo.createWorker(userId, {
      headline: input.headline ?? null,
      serviceRadiusKm: input.serviceRadiusKm ?? 10,
      publicSlug: slug,
    });

    return toMyProfile(worker);
  }

  private async generateUniqueSlug(seed: string): Promise<string> {
    const base = slugify(seed);
    let candidate = `${base}-${randomSuffix()}`;
    for (let attempt = 0; attempt < 5 && (await this.repo.slugExists(candidate)); attempt += 1) {
      candidate = `${base}-${randomSuffix()}`;
    }
    return candidate;
  }
}
