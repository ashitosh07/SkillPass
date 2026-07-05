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
    findById: jest.fn().mockResolvedValue(makeBooking({ status: 'ARRIVED' })),
    transition: jest.fn().mockResolvedValue(makeBooking({ status: 'STARTED' })),
    ...overrides,
  };
  const customers = { ensure: jest.fn().mockResolvedValue({ id: 'cust1' }) };
  const notifications = { notify: jest.fn().mockResolvedValue(undefined) };
  const startCodes = {
    issue: jest.fn().mockResolvedValue('1234'),
    verify: jest.fn().mockResolvedValue('ok'),
    discard: jest.fn().mockResolvedValue(undefined),
  };
  const config = { get: jest.fn().mockReturnValue(undefined) }; // falls back to the service's own defaults
  return { repo, customers, notifications, startCodes, config };
}

function makeService(deps: ReturnType<typeof makeDeps>) {
  return new BookingService(
    deps.repo as any,
    deps.customers as any,
    deps.notifications as any,
    deps.startCodes as any,
    deps.config as any,
  );
}

describe('BookingService.create — worker approval gate', () => {
  it('creates the booking and notifies the worker when the worker is APPROVED', async () => {
    const deps = makeDeps();
    const service = makeService(deps);

    const result = await service.create('customerUser', {
      serviceId: 'svc1',
      addressId: 'addr1',
      workerId: 'w1',
    });

    expect(deps.repo.create).toHaveBeenCalledTimes(1);
    expect(deps.notifications.notify).toHaveBeenCalledWith(
      'workerUser',
      expect.any(String),
      expect.objectContaining({ bookingCode: 'SP-TEST01' }),
    );
    expect(result.status).toBe('MATCHED');
  });

  it('rejects booking a worker that is still SUBMITTED (not yet approved)', async () => {
    const deps = makeDeps({ workerOnboardingStatus: jest.fn().mockResolvedValue('SUBMITTED') });
    const service = makeService(deps);

    await expect(
      service.create('customerUser', { serviceId: 'svc1', addressId: 'addr1', workerId: 'w1' }),
    ).rejects.toMatchObject({ status: 422 });
    expect(deps.repo.create).not.toHaveBeenCalled();
  });

  it('rejects booking a worker that does not exist', async () => {
    const deps = makeDeps({ workerOnboardingStatus: jest.fn().mockResolvedValue(null) });
    const service = makeService(deps);

    await expect(
      service.create('customerUser', { serviceId: 'svc1', addressId: 'addr1', workerId: 'ghost' }),
    ).rejects.toMatchObject({ status: 404 });
    expect(deps.repo.create).not.toHaveBeenCalled();
  });
});

describe('BookingService start-OTP handshake — attempt-limited, TTL-backed', () => {
  it('issues a code via the shared Redis code store, scoped to the booking', async () => {
    const deps = makeDeps();
    const service = makeService(deps);

    await service.requestStartOtp('workerUser', 'b1');

    expect(deps.startCodes.issue).toHaveBeenCalledWith('booking-otp:b1', expect.any(Number), expect.any(Number));
  });

  it('transitions ARRIVED -> STARTED when the code store confirms the code', async () => {
    const deps = makeDeps();
    const service = makeService(deps);

    const result = await service.verifyStartOtp('workerUser', 'b1', '1234');

    expect(deps.startCodes.verify).toHaveBeenCalledWith('booking-otp:b1', '1234', expect.any(Number));
    expect(deps.repo.transition).toHaveBeenCalledWith('b1', 'ARRIVED', 'STARTED', 'WORKER', expect.any(String));
    expect(result.status).toBe('STARTED');
  });

  it('rejects an incorrect code without transitioning', async () => {
    const deps = makeDeps();
    deps.startCodes.verify = jest.fn().mockResolvedValue('invalid_code');
    const service = makeService(deps);

    await expect(service.verifyStartOtp('workerUser', 'b1', '0000')).rejects.toMatchObject({ status: 400 });
    expect(deps.repo.transition).not.toHaveBeenCalled();
  });

  it('locks out after too many incorrect attempts instead of transitioning', async () => {
    const deps = makeDeps();
    deps.startCodes.verify = jest.fn().mockResolvedValue('too_many_attempts');
    const service = makeService(deps);

    await expect(service.verifyStartOtp('workerUser', 'b1', '9999')).rejects.toMatchObject({ status: 429 });
    expect(deps.repo.transition).not.toHaveBeenCalled();
  });

  it('rejects verification when no code was ever issued (expired or never requested)', async () => {
    const deps = makeDeps();
    deps.startCodes.verify = jest.fn().mockResolvedValue('not_found');
    const service = makeService(deps);

    await expect(service.verifyStartOtp('workerUser', 'b1', '1234')).rejects.toMatchObject({ status: 400 });
    expect(deps.repo.transition).not.toHaveBeenCalled();
  });

  it('refuses to verify a start-OTP outside of ARRIVED status', async () => {
    const deps = makeDeps();
    deps.repo.findById = jest.fn().mockResolvedValue(makeBooking({ status: 'STARTED' }));
    const service = makeService(deps);

    await expect(service.verifyStartOtp('workerUser', 'b1', '1234')).rejects.toMatchObject({ status: 409 });
    expect(deps.startCodes.verify).not.toHaveBeenCalled();
  });
});
