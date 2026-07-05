'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import type {
  BookingView,
  Category,
  InvoiceView,
  Page,
  PublicWorkerProfile,
  Service,
  TrustBreakdown,
  WorkerCard,
  WorkerReviews,
} from './types';

export function useCategories() {
  return useQuery({ queryKey: ['categories'], queryFn: () => api.get<Category[]>('/categories') });
}

export function useServices(slug?: string) {
  return useQuery({
    queryKey: ['services', slug],
    queryFn: () => api.get<Service[]>(`/categories/${slug}/services`),
    enabled: Boolean(slug),
  });
}

export interface SearchParams {
  category?: string;
  lat: number;
  lng: number;
  radiusKm: number;
  maxPrice?: number;
  availableNow?: boolean;
  language?: string;
  sort: string;
}

export function useSearch(params: SearchParams, enabled = true) {
  const qs = new URLSearchParams();
  qs.set('lat', String(params.lat));
  qs.set('lng', String(params.lng));
  qs.set('radiusKm', String(params.radiusKm));
  qs.set('sort', params.sort);
  if (params.category) qs.set('category', params.category);
  if (params.maxPrice != null) qs.set('maxPrice', String(params.maxPrice));
  if (params.availableNow) qs.set('availableNow', 'true');
  if (params.language) qs.set('language', params.language);

  return useQuery({
    queryKey: ['search', params],
    queryFn: () => api.get<Page<WorkerCard>>(`/search/workers?${qs.toString()}`),
    enabled,
  });
}

export function useWorkerProfile(slug: string) {
  return useQuery({
    queryKey: ['worker', slug],
    queryFn: () => api.get<PublicWorkerProfile>(`/w/${slug}`),
    enabled: Boolean(slug),
  });
}

export function useTrust(workerId?: string) {
  return useQuery({
    queryKey: ['trust', workerId],
    queryFn: () => api.get<TrustBreakdown>(`/workers/${workerId}/trust`),
    enabled: Boolean(workerId),
  });
}

export function useReviews(workerId?: string) {
  return useQuery({
    queryKey: ['reviews', workerId],
    queryFn: () => api.get<WorkerReviews>(`/workers/${workerId}/reviews`),
    enabled: Boolean(workerId),
  });
}

export function useMyBookings(role: 'customer' | 'worker', enabled = true) {
  return useQuery({
    queryKey: ['bookings', role],
    queryFn: () => api.get<Page<BookingView>>(`/bookings?role=${role}&pageSize=50`),
    enabled,
  });
}

export function useBooking(id: string, enabled = true) {
  return useQuery({
    queryKey: ['booking', id],
    queryFn: () => api.get<BookingView>(`/bookings/${id}`),
    enabled: enabled && Boolean(id),
  });
}

const REVIEWABLE_STATUSES = ['COMPLETED', 'PAID', 'REVIEWED'];
const INVOICED_STATUSES = ['PAID', 'REVIEWED'];

export function isReviewable(status: string): boolean {
  return REVIEWABLE_STATUSES.includes(status);
}

export function useInvoice(bookingId: string, status: string) {
  return useQuery({
    queryKey: ['invoice', bookingId],
    queryFn: () => api.get<InvoiceView>(`/bookings/${bookingId}/invoice`),
    enabled: INVOICED_STATUSES.includes(status),
    retry: false,
  });
}
