import { Injectable } from '@nestjs/common';
import { ActorType, BookingStatus, JobPhase, Prisma } from '@prisma/client';
import { PrismaService } from '../../../infra/prisma/prisma.service';
import { BookingFull, CreateBookingData, IBookingRepository, bookingInclude } from '../application/ports';

@Injectable()
export class PrismaBookingRepository implements IBookingRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: CreateBookingData, actorType: ActorType): Promise<BookingFull> {
    return this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.create({
        data: {
          code: data.code,
          customerId: data.customerId,
          workerId: data.workerId,
          serviceId: data.serviceId,
          addressId: data.addressId,
          status: data.status,
          scheduledFor: data.scheduledFor,
          notes: data.notes,
          estimatedTotal: data.estimatedTotal,
        },
      });
      await tx.jobEvent.create({
        data: { bookingId: booking.id, fromStatus: null, toStatus: data.status, actorType, note: 'Booking created' },
      });
      return tx.booking.findUniqueOrThrow({ where: { id: booking.id }, include: bookingInclude });
    });
  }

  findById(id: string): Promise<BookingFull | null> {
    return this.prisma.booking.findUnique({ where: { id }, include: bookingInclude });
  }

  async listForCustomer(
    customerId: string,
    page: number,
    pageSize: number,
  ): Promise<{ items: BookingFull[]; total: number }> {
    const [items, total] = await Promise.all([
      this.prisma.booking.findMany({
        where: { customerId },
        include: bookingInclude,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.booking.count({ where: { customerId } }),
    ]);
    return { items, total };
  }

  async listForWorker(
    workerId: string,
    page: number,
    pageSize: number,
  ): Promise<{ items: BookingFull[]; total: number }> {
    const [items, total] = await Promise.all([
      this.prisma.booking.findMany({
        where: { workerId },
        include: bookingInclude,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.booking.count({ where: { workerId } }),
    ]);
    return { items, total };
  }

  async listByStatus(
    status: BookingStatus,
    page: number,
    pageSize: number,
  ): Promise<{ items: BookingFull[]; total: number }> {
    const [items, total] = await Promise.all([
      this.prisma.booking.findMany({
        where: { status },
        include: bookingInclude,
        orderBy: { createdAt: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.booking.count({ where: { status } }),
    ]);
    return { items, total };
  }

  transition(
    bookingId: string,
    from: BookingStatus,
    to: BookingStatus,
    actorType: ActorType,
    note: string | null,
    extra?: Prisma.BookingUpdateInput,
  ): Promise<BookingFull> {
    return this.prisma.$transaction(async (tx) => {
      await tx.booking.update({ where: { id: bookingId }, data: { status: to, ...(extra ?? {}) } });
      await tx.jobEvent.create({
        data: { bookingId, fromStatus: from, toStatus: to, actorType, note },
      });
      return tx.booking.findUniqueOrThrow({ where: { id: bookingId }, include: bookingInclude });
    });
  }

  async addPhoto(
    bookingId: string,
    phase: JobPhase,
    mediaKey: string,
    geoLat: number | null,
    geoLng: number | null,
  ): Promise<void> {
    await this.prisma.jobPhoto.create({ data: { bookingId, phase, mediaKey, geoLat, geoLng } });
  }

  async serviceExists(serviceId: string): Promise<boolean> {
    return (await this.prisma.service.count({ where: { id: serviceId } })) > 0;
  }

  async workerExists(workerId: string): Promise<boolean> {
    return (await this.prisma.workerProfile.count({ where: { id: workerId } })) > 0;
  }

  async workerOnboardingStatus(workerId: string): Promise<string | null> {
    const worker = await this.prisma.workerProfile.findUnique({
      where: { id: workerId },
      select: { onboardingStatus: true },
    });
    return worker?.onboardingStatus ?? null;
  }

  async addressBelongsTo(addressId: string, customerId: string): Promise<boolean> {
    return (await this.prisma.address.count({ where: { id: addressId, customerId } })) > 0;
  }

  async findWorkerIdByUserId(userId: string): Promise<string | null> {
    const worker = await this.prisma.workerProfile.findUnique({ where: { userId }, select: { id: true } });
    return worker?.id ?? null;
  }
}
