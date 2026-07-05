import { Inject, Injectable, Logger } from '@nestjs/common';
import Redis from 'ioredis';
import { REDIS } from '../../../infra/redis/redis.module';
import { CatalogErrors } from '../catalog.errors';
import {
  CategoryResponse,
  PriceEstimate,
  ServiceResponse,
  toCategoryResponse,
  toServiceResponse,
} from './contracts';
import { CATALOG_REPOSITORY, ICatalogRepository } from './ports';

const CATEGORIES_CACHE_KEY = 'catalog:categories:v1';
const CATEGORIES_TTL_SECONDS = 60;

@Injectable()
export class CatalogService {
  private readonly logger = new Logger(CatalogService.name);

  constructor(
    @Inject(CATALOG_REPOSITORY) private readonly repo: ICatalogRepository,
    @Inject(REDIS) private readonly redis: Redis,
  ) {}

  /** Read-through Redis cache: categories change rarely and this is a hot public endpoint. */
  async listCategories(): Promise<CategoryResponse[]> {
    try {
      const cached = await this.redis.get(CATEGORIES_CACHE_KEY);
      if (cached) {
        return JSON.parse(cached) as CategoryResponse[];
      }
    } catch (err) {
      this.logger.warn(`categories cache read failed: ${String(err)}`);
    }

    const categories = (await this.repo.listCategories()).map(toCategoryResponse);

    try {
      await this.redis.set(CATEGORIES_CACHE_KEY, JSON.stringify(categories), 'EX', CATEGORIES_TTL_SECONDS);
    } catch (err) {
      this.logger.warn(`categories cache write failed: ${String(err)}`);
    }

    return categories;
  }

  async listServicesBySlug(slug: string): Promise<ServiceResponse[]> {
    const category = await this.repo.findCategoryBySlug(slug);
    if (!category) {
      throw CatalogErrors.categoryNotFound();
    }
    return (await this.repo.listServicesByCategory(category.id)).map(toServiceResponse);
  }

  async estimate(serviceId: string, city: string): Promise<PriceEstimate> {
    const service = await this.repo.findServiceById(serviceId);
    if (!service) {
      throw CatalogErrors.serviceNotFound();
    }

    const rateCard = await this.repo.findActiveRateCard(serviceId, city);
    if (!rateCard) {
      throw CatalogErrors.rateCardNotFound();
    }

    return {
      serviceId,
      labour: { amount: rateCard.baseLabour.toNumber(), currency: 'INR' },
      visitationFee: { amount: rateCard.visitationFee.toNumber(), currency: 'INR' },
      estimatedDurationMin: rateCard.durationMin,
      confidence: 0.7,
      source: 'rate-card-v1',
    };
  }

  async invalidateCategoriesCache(): Promise<void> {
    try {
      await this.redis.del(CATEGORIES_CACHE_KEY);
    } catch (err) {
      this.logger.warn(`categories cache invalidation failed: ${String(err)}`);
    }
  }
}
