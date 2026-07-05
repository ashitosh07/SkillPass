import { Module } from '@nestjs/common';
import { SearchController } from './api/search.controller';
import { SEARCH_REPOSITORY } from './application/ports';
import { SearchService } from './application/search.service';
import { PrismaSearchRepository } from './infrastructure/prisma-search.repository';

@Module({
  controllers: [SearchController],
  providers: [SearchService, { provide: SEARCH_REPOSITORY, useClass: PrismaSearchRepository }],
})
export class SearchModule {}
