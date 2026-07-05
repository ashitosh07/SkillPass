import { Category, Service } from '@prisma/client';

export interface Money {
  amount: number;
  currency: string;
}

export interface CategoryResponse {
  id: string;
  name: string;
  slug: string;
  iconKey: string | null;
}

export interface ServiceResponse {
  id: string;
  name: string;
  description: string | null;
  categoryId: string;
}

export interface PriceEstimate {
  serviceId: string;
  labour: Money;
  visitationFee: Money;
  estimatedDurationMin: number;
  confidence: number;
  source: string;
}

export const toCategoryResponse = (c: Category): CategoryResponse => ({
  id: c.id,
  name: c.name,
  slug: c.slug,
  iconKey: c.iconKey,
});

export const toServiceResponse = (s: Service): ServiceResponse => ({
  id: s.id,
  name: s.name,
  description: s.description,
  categoryId: s.categoryId,
});
