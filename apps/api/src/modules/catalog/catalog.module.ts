import { Module } from '@nestjs/common';
import { CatalogAdminController } from './api/catalog-admin.controller';
import { CatalogController } from './api/catalog.controller';
import { CatalogAdminService } from './application/catalog-admin.service';
import { CatalogService } from './application/catalog.service';
import { CATALOG_REPOSITORY } from './application/ports';
import { PrismaCatalogRepository } from './infrastructure/prisma-catalog.repository';

@Module({
  controllers: [CatalogController, CatalogAdminController],
  providers: [
    CatalogService,
    CatalogAdminService,
    { provide: CATALOG_REPOSITORY, useClass: PrismaCatalogRepository },
  ],
})
export class CatalogModule {}
