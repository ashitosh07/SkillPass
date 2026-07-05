import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../common/decorators';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';
import { SearchService } from '../application/search.service';
import { SearchQueryDto, SearchQuerySchema } from './dto';

@ApiTags('search')
@Controller({ version: '1' })
export class SearchController {
  constructor(private readonly search: SearchService) {}

  @Public()
  @Get('search/workers')
  @ApiOperation({ summary: 'Find nearby workers with filters (category, distance, price, language, availability)' })
  workers(@Query(new ZodValidationPipe(SearchQuerySchema)) q: SearchQueryDto) {
    return this.search.nearby(
      {
        category: q.category,
        lat: q.lat,
        lng: q.lng,
        radiusKm: q.radiusKm,
        maxPrice: q.maxPrice,
        availableNow: q.availableNow,
        language: q.language,
      },
      q.sort,
      q.page,
      q.pageSize,
    );
  }
}
