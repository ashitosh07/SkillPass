import { BookingStatus } from '@prisma/client';

/**
 * The authoritative booking lifecycle. A transition not listed here is rejected
 * with a 409 — the server, not the client, owns valid state progression.
 */
export const ALLOWED_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  REQUESTED: [BookingStatus.MATCHED, BookingStatus.CANCELLED],
  MATCHED: [BookingStatus.ACCEPTED, BookingStatus.REJECTED, BookingStatus.CANCELLED],
  ACCEPTED: [BookingStatus.ENROUTE, BookingStatus.CANCELLED, BookingStatus.NO_SHOW],
  ENROUTE: [BookingStatus.ARRIVED, BookingStatus.CANCELLED],
  ARRIVED: [BookingStatus.STARTED, BookingStatus.CANCELLED, BookingStatus.NO_SHOW],
  STARTED: [BookingStatus.IN_PROGRESS, BookingStatus.AWAITING_APPROVAL, BookingStatus.CANCELLED],
  IN_PROGRESS: [BookingStatus.AWAITING_APPROVAL, BookingStatus.CANCELLED],
  AWAITING_APPROVAL: [BookingStatus.COMPLETED, BookingStatus.DISPUTED],
  COMPLETED: [BookingStatus.PAID],
  PAID: [BookingStatus.REVIEWED],
  REVIEWED: [],
  REJECTED: [],
  CANCELLED: [],
  NO_SHOW: [],
  DISPUTED: [BookingStatus.IN_PROGRESS, BookingStatus.COMPLETED, BookingStatus.CANCELLED],
};

export function canTransition(from: BookingStatus, to: BookingStatus): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}
