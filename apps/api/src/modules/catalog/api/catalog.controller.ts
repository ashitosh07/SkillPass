import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../common/decorators';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';
import { CatalogService } from '../application/catalog.service';
import { EstimateQueryDto, EstimateQuerySchema } from './dto';

@ApiTags('catalog')
@Controller({ version: '1' })
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Public()
  @Get('categories')
  @ApiOperation({ summary: 'List active service categories' })
  categories() {
    return this.catalog.listCategories();
  }

  @Public()
  @Get('categories/:slug/services')
  @ApiOperation({ summary: 'List services within a category' })
  services(@Param('slug') slug: string) {
    return this.catalog.listServicesBySlug(slug);
  }

  @Public()
  @Get('services/:id/estimate')
  @ApiOperation({ summary: 'Rules-based price estimate for a service in a city' })
  estimate(
    @Param('id') id: string,
    @Query(new ZodValidationPipe(EstimateQuerySchema)) query: EstimateQueryDto,
  ) {
    return this.catalog.estimate(id, query.city);
  }
}
