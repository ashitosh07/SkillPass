import { NotificationChannel } from '@prisma/client';
import { NotificationService } from './notification.service';

function makeRepo(prefs: Record<string, boolean> = {}) {
  let counter = 0;
  return {
    create: jest.fn().mockImplementation(() => Promise.resolve({ id: `n${++counter}` })),
    markSent: jest.fn().mockResolvedValue(undefined),
    markFailed: jest.fn().mockResolvedValue(undefined),
    getPreferences: jest.fn().mockResolvedValue(prefs),
    listForUser: jest.fn(),
    markRead: jest.fn(),
    setPreference: jest.fn(),
    getUserPhone: jest.fn(),
  };
}

describe('NotificationService', () => {
  it('always records and marks an IN_APP notification as sent', async () => {
    const repo = makeRepo();
    const service = new NotificationService(repo as any, []);

    await service.notify('user1', 'booking.accepted', { bookingCode: 'SP-1' });

    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'user1', channel: NotificationChannel.IN_APP }),
    );
    expect(repo.markSent).toHaveBeenCalledWith('n1');
  });

  it('dispatches to every enabled channel adapter and records the result', async () => {
    const repo = makeRepo();
    const push = { channel: NotificationChannel.PUSH, send: jest.fn().mockResolvedValue({ status: 'SENT', providerRef: 'ref1' }) };
    const service = new NotificationService(repo as any, [push as any]);

    await service.notify('user1', 'booking.accepted', {});

    expect(push.send).toHaveBeenCalledWith('user1', 'booking.accepted', {});
    expect(repo.markSent).toHaveBeenCalledWith('n2', 'ref1');
  });

  it('skips a channel the user has explicitly disabled', async () => {
    const repo = makeRepo({ [NotificationChannel.SMS]: false });
    const sms = { channel: NotificationChannel.SMS, send: jest.fn() };
    const service = new NotificationService(repo as any, [sms as any]);

    await service.notify('user1', 'booking.accepted', {});

    expect(sms.send).not.toHaveBeenCalled();
    // only the in-app row was created
    expect(repo.create).toHaveBeenCalledTimes(1);
  });

  it('marks the channel record failed (without throwing) when the adapter errors', async () => {
    const repo = makeRepo();
    const flaky = { channel: NotificationChannel.PUSH, send: jest.fn().mockRejectedValue(new Error('fcm down')) };
    const service = new NotificationService(repo as any, [flaky as any]);

    await expect(service.notify('user1', 'booking.accepted', {})).resolves.toBeUndefined();
    expect(repo.markFailed).toHaveBeenCalledWith('n2');
  });
});
