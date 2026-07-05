import { Injectable } from '@nestjs/common';
import { Category, RateCard, Service, Skill } from '@prisma/client';
import { PrismaService } from '../../../infra/prisma/prisma.service';
import { ICatalogRepository } from '../application/ports';

@Injectable()
export class PrismaCatalogRepository implements ICatalogRepository {
  constructor(private readonly prisma: PrismaService) {}

  listCategories(): Promise<Category[]> {
    return this.prisma.category.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } });
  }

  findCategoryBySlug(slug: string): Promise<Category | null> {
    return this.prisma.category.findUnique({ where: { slug } });
  }

  listServicesByCategory(categoryId: string): Promise<Service[]> {
    return this.prisma.service.findMany({
      where: { categoryId, isActive: true },
      orderBy: { name: 'asc' },
    });
  }

  findServiceById(id: string): Promise<Service | null> {
    return this.prisma.service.findUnique({ where: { id } });
  }

  findActiveRateCard(serviceId: string, city: string): Promise<RateCard | null> {
    const now = new Date();
    return this.prisma.rateCard.findFirst({
      where: {
        serviceId,
        city,
        effectiveFrom: { lte: now },
        OR: [{ effectiveTo: null }, { effectiveTo: { gt: now } }],
      },
      orderBy: { effectiveFrom: 'desc' },
    });
  }

  createCategory(input: { name: string; slug: string; iconKey?: string | null }): Promise<Category> {
    return this.prisma.category.create({ data: input });
  }

  createSkill(input: { categoryId: string; name: string }): Promise<Skill> {
    return this.prisma.skill.create({ data: input });
  }

  createService(input: {
    categoryId: string;
    name: string;
    description?: string | null;
  }): Promise<Service> {
    return this.prisma.service.create({ data: input });
  }

  createRateCard(input: {
    serviceId: string;
    city: string;
    baseLabour: number;
    visitationFee?: number;
    durationMin?: number;
  }): Promise<RateCard> {
    return this.prisma.rateCard.create({
      data: {
        serviceId: input.serviceId,
        city: input.city,
        baseLabour: input.baseLabour,
        visitationFee: input.visitationFee ?? 0,
        durationMin: input.durationMin ?? 60,
      },
    });
  }
}
