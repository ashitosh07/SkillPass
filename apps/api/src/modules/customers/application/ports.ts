import { Address, Prisma } from '@prisma/client';

export const CUSTOMER_REPOSITORY = Symbol('CUSTOMER_REPOSITORY');

export interface AddAddressInput {
  label: string;
  line1: string;
  line2?: string;
  city: string;
  pincode: string;
  lat?: number;
  lng?: number;
  isDefault?: boolean;
}

export type FavouriteWithWorker = Prisma.FavouriteWorkerGetPayload<{
  include: { worker: { select: { id: true; publicSlug: true; headline: true; hourlyRate: true } } };
}>;

export interface ICustomerRepository {
  ensureProfile(userId: string): Promise<{ id: string }>;
  findProfileIdByUserId(userId: string): Promise<string | null>;
  listAddresses(customerId: string): Promise<Address[]>;
  addAddress(customerId: string, data: AddAddressInput): Promise<Address>;
  addressBelongsTo(customerId: string, addressId: string): Promise<boolean>;
  deleteAddress(customerId: string, addressId: string): Promise<void>;
  setDefaultAddress(customerId: string, addressId: string): Promise<void>;
  listFavourites(customerId: string): Promise<FavouriteWithWorker[]>;
  addFavourite(customerId: string, workerId: string): Promise<void>;
  removeFavourite(customerId: string, workerId: string): Promise<void>;
  workerExists(workerId: string): Promise<boolean>;
}
