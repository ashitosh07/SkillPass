import { AdminReviewsService } from './admin-reviews.service';

function makeDeps() {
  const moderation = {
    listAll: jest.fn().mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 }),
    hide: jest.fn().mockResolvedValue(undefined),
    restore: jest.fn().mockResolvedValue(undefined),
  };
  const audit = { record: jest.fn().mockResolvedValue(undefined) };
  return { moderation, audit };
}

describe('AdminReviewsService', () => {
  it('lists all reviews for moderation, paginated', async () => {
    const deps = makeDeps();
    const service = new AdminReviewsService(deps.moderation as any, deps.audit as any);

    await service.list(1, 20);

    expect(deps.moderation.listAll).toHaveBeenCalledWith(1, 20);
  });

  it('hiding a review delegates to moderation and writes an audit log entry', async () => {
    const deps = makeDeps();
    const service = new AdminReviewsService(deps.moderation as any, deps.audit as any);

    await service.hide('adminUser', 'rev1');

    expect(deps.moderation.hide).toHaveBeenCalledWith('rev1');
    expect(deps.audit.record).toHaveBeenCalledWith({
      actorId: 'adminUser',
      action: 'review.hidden',
      entityType: 'Review',
      entityId: 'rev1',
    });
  });

  it('restoring a review delegates to moderation and writes an audit log entry', async () => {
    const deps = makeDeps();
    const service = new AdminReviewsService(deps.moderation as any, deps.audit as any);

    await service.restore('adminUser', 'rev1');

    expect(deps.moderation.restore).toHaveBeenCalledWith('rev1');
    expect(deps.audit.record).toHaveBeenCalledWith({
      actorId: 'adminUser',
      action: 'review.restored',
      entityType: 'Review',
      entityId: 'rev1',
    });
  });

  it('propagates a moderation failure without writing an audit log entry (e.g. review does not exist)', async () => {
    const deps = makeDeps();
    deps.moderation.hide = jest.fn().mockRejectedValue(new Error('not found'));
    const service = new AdminReviewsService(deps.moderation as any, deps.audit as any);

    await expect(service.hide('adminUser', 'ghost')).rejects.toThrow('not found');
    expect(deps.audit.record).not.toHaveBeenCalled();
  });
});
