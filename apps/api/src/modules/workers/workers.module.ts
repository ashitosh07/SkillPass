import { Module } from '@nestjs/common';
import { PublicProfileController, WorkersController } from './api/workers.controller';
import { KYC_PROVIDER, WORKER_REPOSITORY } from './application/ports';
import { PublicProfileService } from './application/public-profile.service';
import { RegisterWorkerService } from './application/register-worker.service';
import { SubmitKycService } from './application/submit-kyc.service';
import { WorkerApprovalService } from './application/worker-approval.service';
import { WorkerProfileService } from './application/worker-profile.service';
import { DevKycProvider } from './infrastructure/dev-kyc.provider';
import { PrismaWorkerRepository } from './infrastructure/prisma-worker.repository';

@Module({
  controllers: [WorkersController, PublicProfileController],
  providers: [
    RegisterWorkerService,
    WorkerProfileService,
    SubmitKycService,
    PublicProfileService,
    WorkerApprovalService,
    { provide: WORKER_REPOSITORY, useClass: PrismaWorkerRepository },
    { provide: KYC_PROVIDER, useClass: DevKycProvider },
  ],
  exports: [WorkerApprovalService],
})
export class WorkersModule {}
