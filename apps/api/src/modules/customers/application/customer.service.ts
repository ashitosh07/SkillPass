import { Inject, Injectable } from '@nestjs/common';
import { CustomerErrors } from '../customers.errors';
import { AddressView, FavouriteView, toAddressView, toFavouriteView } from './contracts';
import { AddAddressInput, CUSTOMER_REPOSITORY, ICustomerRepository } from './ports';

@Injectable()
export class CustomerService {
  constructor(@Inject(CUSTOMER_REPOSITORY) private readonly repo: ICustomerRepository) {}

  /** Ensures a customer profile exists and returns its id. Used by other modules (e.g. bookings). */
  ensure(userId: string): Promise<{ id: string }> {
    return this.repo.ensureProfile(userId);
  }

  async getMe(userId: string): Promise<{ id: string }> {
    return this.repo.ensureProfile(userId);
  }

  async listAddresses(userId: string): Promise<AddressView[]> {
    const { id } = await this.repo.ensureProfile(userId);
    return (await this.repo.listAddresses(id)).map(toAddressView);
  }

  async addAddress(userId: string, input: AddAddressInput): Promise<AddressView> {
    const { id } = await this.repo.ensureProfile(userId);
    return toAddressView(await this.repo.addAddress(id, input));
  }

  async deleteAddress(userId: string, addressId: string): Promise<void> {
    const { id } = await this.repo.ensureProfile(userId);
    if (!(await this.repo.addressBelongsTo(id, addressId))) {
      throw CustomerErrors.addressNotFound();
    }
    await this.repo.deleteAddress(id, addressId);
  }

  async setDefaultAddress(userId: string, addressId: string): Promise<void> {
    const { id } = await this.repo.ensureProfile(userId);
    if (!(await this.repo.addressBelongsTo(id, addressId))) {
      throw CustomerErrors.addressNotFound();
    }
    await this.repo.setDefaultAddress(id, addressId);
  }

  async listFavourites(userId: string): Promise<FavouriteView[]> {
    const { id } = await this.repo.ensureProfile(userId);
    return (await this.repo.listFavourites(id)).map(toFavouriteView);
  }

  async addFavourite(userId: string, workerId: string): Promise<void> {
    const { id } = await this.repo.ensureProfile(userId);
    if (!(await this.repo.workerExists(workerId))) {
      throw CustomerErrors.workerNotFound();
    }
    await this.repo.addFavourite(id, workerId);
  }

  async removeFavourite(userId: string, workerId: string): Promise<void> {
    const { id } = await this.repo.ensureProfile(userId);
    await this.repo.removeFavourite(id, workerId);
  }
}
