import { BookingService } from './booking.service';

function makeBooking(overrides: Record<string, unknown> = {}) {
  return {
    id: 'b1',
    code: 'SP-TEST01',
    status: 'MATCHED',
    customerId: 'cust1',
    workerId: 'w1',
    customer: { id: 'cust1', userId: 'customerUser' },
    worker: { id: 'w1', userId: 'workerUser', publicSlug: 'pro', headline: 'Pro' },
    service: { id: 'svc1', name: 'Ceiling fan installation', category: { name: 'Electrician' } },
    address: { id: 'addr1', label: 'Home', line1: 'x', line2: null, city: 'Pune', pincode: '411001', lat: 1, lng: 1 },
    events: [],
    photos: [],
    ...overrides,
  };
}

function makeDeps(overrides: Partial<Record<string, jest.Mock>> = {}) {
  const repo = {
    serviceExists: jest.fn().mockResolvedValue(true),
    workerExists: jest.fn().mockResolvedValue(true),
    workerOnboardingStatus: jest.fn().mockResolvedValue('APPROVED'),
    addressBelongsTo: jest.fn().mockResolvedValue(true),
    create: jest.fn().mockResolvedValue(makeBooking()),
    ...overrides,
  };
  const customers = { ensure: jest.fn().mockResolvedValue({ id: 'cust1' }) };
  const notifications = { notify: jest.fn().mockResolvedValue(undefined) };
  return { repo, customers, notifications };
}

describe('BookingService.create — worker approval gate', () => {
  it('creates the booking and notifies the worker when the worker is APPROVED', async () => {
    const { repo, customers, notifications } = makeDeps();
    const service = new BookingService(repo as any, customers as any, notifications as any);

    const result = await service.create('customerUser', {
      serviceId: 'svc1',
      addressId: 'addr1',
      workerId: 'w1',
    });

    expect(repo.create).toHaveBeenCalledTimes(1);
    expect(notifications.notify).toHaveBeenCalledWith(
      'workerUser',
      expect.any(String),
      expect.objectContaining({ bookingCode: 'SP-TEST01' }),
    );
    expect(result.status).toBe('MATCHED');
  });

  it('rejects booking a worker that is still SUBMITTED (not yet approved)', async () => {
    const { repo, customers, notifications } = makeDeps({
      workerOnboardingStatus: jest.fn().mockResolvedValue('SUBMITTED'),
    });
    const service = new BookingService(repo as any, customers as any, notifications as any);

    await expect(
      service.create('customerUser', { serviceId: 'svc1', addressId: 'addr1', workerId: 'w1' }),
    ).rejects.toMatchObject({ status: 422 });
    expect(repo.create).not.toHaveBeenCalled();
  });

  it('rejects booking a worker that does not exist', async () => {
    const { repo, customers, notifications } = makeDeps({
      workerOnboardingStatus: jest.fn().mockResolvedValue(null),
    });
    const service = new BookingService(repo as any, customers as any, notifications as any);

    await expect(
      service.create('customerUser', { serviceId: 'svc1', addressId: 'addr1', workerId: 'ghost' }),
    ).rejects.toMatchObject({ status: 404 });
    expect(repo.create).not.toHaveBeenCalled();
  });
});
