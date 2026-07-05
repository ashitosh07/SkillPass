import { OnboardingStatus } from '@prisma/client';
import { AdminWorkersService } from './admin-workers.service';

function makeDeps() {
  const approvals = {
    listByStatus: jest.fn().mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0, totalPages: 0 }),
    approve: jest.fn().mockResolvedValue({ workerId: 'w1', userId: 'workerUser', slug: 'pro-slug' }),
    reject: jest.fn().mockResolvedValue({ workerId: 'w1', userId: 'workerUser', slug: null }),
  };
  const notifications = { notify: jest.fn().mockResolvedValue(undefined) };
  const audit = { record: jest.fn().mockResolvedValue(undefined) };
  return { approvals, notifications, audit };
}

describe('AdminWorkersService', () => {
  it('lists workers by onboarding status with pagination passed through', async () => {
    const deps = makeDeps();
    const service = new AdminWorkersService(deps.approvals as any, deps.notifications as any, deps.audit as any);

    await service.listByStatus(OnboardingStatus.SUBMITTED, 2, 10);

    expect(deps.approvals.listByStatus).toHaveBeenCalledWith(OnboardingStatus.SUBMITTED, 2, 10);
  });

  it('approving a worker notifies them and writes an audit log entry', async () => {
    const deps = makeDeps();
    const service = new AdminWorkersService(deps.approvals as any, deps.notifications as any, deps.audit as any);

    const outcome = await service.approve('adminUser', 'w1');

    expect(deps.approvals.approve).toHaveBeenCalledWith('w1');
    expect(deps.notifications.notify).toHaveBeenCalledWith('workerUser', expect.any(String), {});
    expect(deps.audit.record).toHaveBeenCalledWith({
      actorId: 'adminUser',
      action: 'worker.approved',
      entityType: 'WorkerProfile',
      entityId: 'w1',
    });
    expect(outcome.slug).toBe('pro-slug');
  });

  it('rejecting a worker notifies them with the reason and writes an audit log entry with that reason', async () => {
    const deps = makeDeps();
    const service = new AdminWorkersService(deps.approvals as any, deps.notifications as any, deps.audit as any);

    await service.reject('adminUser', 'w1', 'Portfolio photos were unclear');

    expect(deps.approvals.reject).toHaveBeenCalledWith('w1');
    expect(deps.notifications.notify).toHaveBeenCalledWith(
      'workerUser',
      expect.any(String),
      { reason: 'Portfolio photos were unclear' },
    );
    expect(deps.audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'worker.rejected',
        entityId: 'w1',
        data: { reason: 'Portfolio photos were unclear' },
      }),
    );
  });
});
