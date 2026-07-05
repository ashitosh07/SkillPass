import { Address } from '@prisma/client';
import { FavouriteWithWorker } from './ports';

export interface AddressView {
  id: string;
  label: string;
  line1: string;
  line2: string | null;
  city: string;
  pincode: string;
  lat: number | null;
  lng: number | null;
  isDefault: boolean;
}

export interface FavouriteView {
  workerId: string;
  slug: string | null;
  headline: string | null;
  hourlyRate: number | null;
}

export const toAddressView = (a: Address): AddressView => ({
  id: a.id,
  label: a.label,
  line1: a.line1,
  line2: a.line2,
  city: a.city,
  pincode: a.pincode,
  lat: a.lat,
  lng: a.lng,
  isDefault: a.isDefault,
});

export const toFavouriteView = (f: FavouriteWithWorker): FavouriteView => ({
  workerId: f.workerId,
  slug: f.worker.publicSlug,
  headline: f.worker.headline,
  hourlyRate: f.worker.hourlyRate ? f.worker.hourlyRate.toNumber() : null,
});
