import { Inject, Injectable } from '@nestjs/common';
import { KycKind, KycStatus } from '@prisma/client';
import { WorkerErrors } from '../workers.errors';
import { IKycProvider, IWorkerRepository, KYC_PROVIDER, WORKER_REPOSITORY } from './ports';

export interface SubmitKycInput {
  kind: KycKind;
  value: string;
}

export interface SubmitKycResult {
  kind: string;
  status: string;
  maskedValue: string | null;
}

@Injectable()
export class SubmitKycService {
  constructor(
    @Inject(WORKER_REPOSITORY) private readonly repo: IWorkerRepository,
    @Inject(KYC_PROVIDER) private readonly kyc: IKycProvider,
  ) {}

  async execute(userId: string, input: SubmitKycInput): Promise<SubmitKycResult> {
    const worker = await this.repo.findByUserId(userId);
    if (!worker) {
      throw WorkerErrors.notAWorker();
    }

    const result = await this.kyc.verify(input.kind, input.value);

    await this.repo.upsertKyc(worker.id, input.kind, {
      status: result.status,
      maskedValue: result.maskedValue,
      providerRef: result.providerRef,
      verifiedAt: result.status === KycStatus.VERIFIED ? new Date() : null,
    });

    return { kind: input.kind, status: result.status, maskedValue: result.maskedValue };
  }
}
