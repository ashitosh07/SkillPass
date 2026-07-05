import { Category, RateCard, Service, Skill } from '@prisma/client';

export const CATALOG_REPOSITORY = Symbol('CATALOG_REPOSITORY');

export interface ICatalogRepository {
  listCategories(): Promise<Category[]>;
  findCategoryBySlug(slug: string): Promise<Category | null>;
  listServicesByCategory(categoryId: string): Promise<Service[]>;
  findServiceById(id: string): Promise<Service | null>;
  findActiveRateCard(serviceId: string, city: string): Promise<RateCard | null>;
  createCategory(input: { name: string; slug: string; iconKey?: string | null }): Promise<Category>;
  createSkill(input: { categoryId: string; name: string }): Promise<Skill>;
  createService(input: { categoryId: string; name: string; description?: string | null }): Promise<Service>;
  createRateCard(input: {
    serviceId: string;
    city: string;
    baseLabour: number;
    visitationFee?: number;
    durationMin?: number;
  }): Promise<RateCard>;
}
