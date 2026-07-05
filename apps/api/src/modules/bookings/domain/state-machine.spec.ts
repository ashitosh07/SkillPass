import { BookingStatus } from '@prisma/client';
import { canTransition } from './state-machine';

describe('booking state machine', () => {
  it('allows the happy-path transitions', () => {
    expect(canTransition(BookingStatus.MATCHED, BookingStatus.ACCEPTED)).toBe(true);
    expect(canTransition(BookingStatus.ACCEPTED, BookingStatus.ENROUTE)).toBe(true);
    expect(canTransition(BookingStatus.ARRIVED, BookingStatus.STARTED)).toBe(true);
    expect(canTransition(BookingStatus.STARTED, BookingStatus.AWAITING_APPROVAL)).toBe(true);
    expect(canTransition(BookingStatus.AWAITING_APPROVAL, BookingStatus.COMPLETED)).toBe(true);
  });

  it('rejects illegal jumps', () => {
    expect(canTransition(BookingStatus.MATCHED, BookingStatus.COMPLETED)).toBe(false);
    expect(canTransition(BookingStatus.REQUESTED, BookingStatus.STARTED)).toBe(false);
    expect(canTransition(BookingStatus.COMPLETED, BookingStatus.CANCELLED)).toBe(false);
    expect(canTransition(BookingStatus.ARRIVED, BookingStatus.COMPLETED)).toBe(false);
  });

  it('treats rejected/cancelled/no-show/reviewed as terminal', () => {
    for (const terminal of [
      BookingStatus.REJECTED,
      BookingStatus.CANCELLED,
      BookingStatus.NO_SHOW,
      BookingStatus.REVIEWED,
    ]) {
      expect(canTransition(terminal, BookingStatus.ACCEPTED)).toBe(false);
    }
  });

  it('lets an admin resolve a dispute either way, but not skip straight to review', () => {
    expect(canTransition(BookingStatus.AWAITING_APPROVAL, BookingStatus.DISPUTED)).toBe(true);
    expect(canTransition(BookingStatus.DISPUTED, BookingStatus.COMPLETED)).toBe(true);
    expect(canTransition(BookingStatus.DISPUTED, BookingStatus.CANCELLED)).toBe(true);
    expect(canTransition(BookingStatus.DISPUTED, BookingStatus.REVIEWED)).toBe(false);
  });
});
