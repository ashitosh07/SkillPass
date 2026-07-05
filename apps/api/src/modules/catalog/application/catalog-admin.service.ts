import { Inject, Injectable } from '@nestjs/common';
import { CatalogService } from './catalog.service';
import { CategoryResponse, ServiceResponse, toCategoryResponse, toServiceResponse } from './contracts';
import { CATALOG_REPOSITORY, ICatalogRepository } from './ports';

@Injectable()
export class CatalogAdminService {
  constructor(
    @Inject(CATALOG_REPOSITORY) private readonly repo: ICatalogRepository,
    private readonly catalog: CatalogService,
  ) {}

  async createCategory(input: { name: string; slug: string; iconKey?: string }): Promise<CategoryResponse> {
    const category = await this.repo.createCategory({
      name: input.name,
      slug: input.slug,
      iconKey: input.iconKey ?? null,
    });
    await this.catalog.invalidateCategoriesCache();
    return toCategoryResponse(category);
  }

  async createSkill(input: { categoryId: string; name: string }): Promise<{ id: string; name: string }> {
    const skill = await this.repo.createSkill(input);
    return { id: skill.id, name: skill.name };
  }

  async createService(input: {
    categoryId: string;
    name: string;
    description?: string;
  }): Promise<ServiceResponse> {
    const service = await this.repo.createService({
      categoryId: input.categoryId,
      name: input.name,
      description: input.description ?? null,
    });
    return toServiceResponse(service);
  }

  async createRateCard(input: {
    serviceId: string;
    city: string;
    baseLabour: number;
    visitationFee?: number;
    durationMin?: number;
  }): Promise<{ id: string }> {
    const rateCard = await this.repo.createRateCard(input);
    return { id: rateCard.id };
  }
}
