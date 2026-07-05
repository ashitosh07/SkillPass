import { Injectable } from '@nestjs/common';
import { Address } from '@prisma/client';
import { PrismaService } from '../../../infra/prisma/prisma.service';
import { AddAddressInput, FavouriteWithWorker, ICustomerRepository } from '../application/ports';

@Injectable()
export class PrismaCustomerRepository implements ICustomerRepository {
  constructor(private readonly prisma: PrismaService) {}

  ensureProfile(userId: string): Promise<{ id: string }> {
    return this.prisma.customerProfile.upsert({
      where: { userId },
      update: {},
      create: { userId },
      select: { id: true },
    });
  }

  async findProfileIdByUserId(userId: string): Promise<string | null> {
    const profile = await this.prisma.customerProfile.findUnique({ where: { userId }, select: { id: true } });
    return profile?.id ?? null;
  }

  listAddresses(customerId: string): Promise<Address[]> {
    return this.prisma.address.findMany({
      where: { customerId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
    });
  }

  async addAddress(customerId: string, data: AddAddressInput): Promise<Address> {
    const existing = await this.prisma.address.count({ where: { customerId } });
    const makeDefault = data.isDefault === true || existing === 0;

    return this.prisma.$transaction(async (tx) => {
      if (makeDefault) {
        await tx.address.updateMany({ where: { customerId }, data: { isDefault: false } });
      }
      return tx.address.create({
        data: {
          customerId,
          label: data.label,
          line1: data.line1,
          line2: data.line2 ?? null,
          city: data.city,
          pincode: data.pincode,
          lat: data.lat ?? null,
          lng: data.lng ?? null,
          isDefault: makeDefault,
        },
      });
    });
  }

  async addressBelongsTo(customerId: string, addressId: string): Promise<boolean> {
    return (await this.prisma.address.count({ where: { id: addressId, customerId } })) > 0;
  }

  async deleteAddress(customerId: string, addressId: string): Promise<void> {
    await this.prisma.address.deleteMany({ where: { id: addressId, customerId } });
  }

  async setDefaultAddress(customerId: string, addressId: string): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.address.updateMany({ where: { customerId }, data: { isDefault: false } }),
      this.prisma.address.update({ where: { id: addressId }, data: { isDefault: true } }),
    ]);
  }

  listFavourites(customerId: string): Promise<FavouriteWithWorker[]> {
    return this.prisma.favouriteWorker.findMany({
      where: { customerId },
      include: { worker: { select: { id: true, publicSlug: true, headline: true, hourlyRate: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async addFavourite(customerId: string, workerId: string): Promise<void> {
    await this.prisma.favouriteWorker.upsert({
      where: { customerId_workerId: { customerId, workerId } },
      update: {},
      create: { customerId, workerId },
    });
  }

  async removeFavourite(customerId: string, workerId: string): Promise<void> {
    await this.prisma.favouriteWorker.deleteMany({ where: { customerId, workerId } });
  }

  async workerExists(workerId: string): Promise<boolean> {
    return (await this.prisma.workerProfile.count({ where: { id: workerId } })) > 0;
  }
}
