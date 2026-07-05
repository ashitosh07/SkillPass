import { RegisterWorkerService } from './register-worker.service';

const workerFull = {
  id: 'w1',
  publicSlug: 'plumber-abc123',
  headline: 'Plumber',
  bio: null,
  yearsExperience: null,
  hourlyRate: null,
  serviceRadiusKm: 10,
  baseLat: null,
  baseLng: null,
  languages: [],
  isAvailable: false,
  onboardingStatus: 'SUBMITTED',
  user: { displayName: null },
  skills: [],
  kyc: [],
  portfolio: [],
  certificates: [],
  availability: [],
};

describe('RegisterWorkerService', () => {
  it('creates a worker profile with a generated unique slug', async () => {
    const repo = {
      existsByUserId: jest.fn().mockResolvedValue(false),
      slugExists: jest.fn().mockResolvedValue(false),
      createWorker: jest.fn().mockResolvedValue(workerFull),
    };

    const service = new RegisterWorkerService(repo as any);
    const result = await service.execute('u1', { headline: 'Plumber' });

    expect(repo.createWorker).toHaveBeenCalledWith(
      'u1',
      expect.objectContaining({
        headline: 'Plumber',
        serviceRadiusKm: 10,
        publicSlug: expect.stringMatching(/^plumber-[a-z0-9]+$/),
      }),
    );
    expect(result.slug).toBe('plumber-abc123');
    expect(result.onboardingStatus).toBe('SUBMITTED');
  });

  it('rejects a second registration for the same account', async () => {
    const repo = { existsByUserId: jest.fn().mockResolvedValue(true) };
    const service = new RegisterWorkerService(repo as any);
    await expect(service.execute('u1', {})).rejects.toMatchObject({ status: 409 });
  });

  it('retries slug generation on collision', async () => {
    const repo = {
      existsByUserId: jest.fn().mockResolvedValue(false),
      slugExists: jest.fn().mockResolvedValueOnce(true).mockResolvedValueOnce(false),
      createWorker: jest.fn().mockResolvedValue(workerFull),
    };

    const service = new RegisterWorkerService(repo as any);
    await service.execute('u1', { headline: 'Plumber' });
    expect(repo.slugExists).toHaveBeenCalledTimes(2);
  });
});
