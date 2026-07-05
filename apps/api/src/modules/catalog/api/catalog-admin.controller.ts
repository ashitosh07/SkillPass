import { Body, Controller, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../../common/decorators';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';
import { CatalogAdminService } from '../application/catalog-admin.service';
import {
  CreateCategoryDto,
  CreateCategorySchema,
  CreateRateCardDto,
  CreateRateCardSchema,
  CreateServiceDto,
  CreateServiceSchema,
  CreateSkillDto,
  CreateSkillSchema,
} from './dto';

@ApiTags('catalog-admin')
@ApiBearerAuth()
@Roles('Admin')
@Controller({ path: 'admin/catalog', version: '1' })
export class CatalogAdminController {
  constructor(private readonly admin: CatalogAdminService) {}

  @Post('categories')
  @ApiOperation({ summary: 'Create a category' })
  createCategory(@Body(new ZodValidationPipe(CreateCategorySchema)) body: CreateCategoryDto) {
    return this.admin.createCategory(body);
  }

  @Post('skills')
  @ApiOperation({ summary: 'Create a skill' })
  createSkill(@Body(new ZodValidationPipe(CreateSkillSchema)) body: CreateSkillDto) {
    return this.admin.createSkill(body);
  }

  @Post('services')
  @ApiOperation({ summary: 'Create a service' })
  createService(@Body(new ZodValidationPipe(CreateServiceSchema)) body: CreateServiceDto) {
    return this.admin.createService(body);
  }

  @Post('rate-cards')
  @ApiOperation({ summary: 'Create a rate card' })
  createRateCard(@Body(new ZodValidationPipe(CreateRateCardSchema)) body: CreateRateCardDto) {
    return this.admin.createRateCard(body);
  }
}
