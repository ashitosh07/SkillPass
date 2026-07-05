import { Module } from '@nestjs/common';
import { TrustController } from './api/trust.controller';
import { TRUST_REPOSITORY } from './application/ports';
import { TrustService } from './application/trust.service';
import { PrismaTrustRepository } from './infrastructure/prisma-trust.repository';

@Module({
  controllers: [TrustController],
  providers: [TrustService, { provide: TRUST_REPOSITORY, useClass: PrismaTrustRepository }],
  exports: [TrustService],
})
export class TrustModule {}
