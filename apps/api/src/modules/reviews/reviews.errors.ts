import { HttpStatus } from '@nestjs/common';
import { AppException } from '../../common/errors/app-exception';

export const ReviewErrors = {
  bookingNotFound: () =>
    new AppException(HttpStatus.NOT_FOUND, {
      code: 'Review.BookingNotFound',
      title: 'Booking not found',
      detail: 'No booking matches that id.',
    }),
  forbidden: () =>
    new AppException(HttpStatus.FORBIDDEN, {
      code: 'Review.Forbidden',
      title: 'Not your booking',
      detail: 'Only the booking customer can review it.',
    }),
  notReviewable: () =>
    new AppException(HttpStatus.CONFLICT, {
      code: 'Review.NotReviewable',
      title: 'Not reviewable yet',
      detail: 'A booking can only be reviewed after it is completed.',
    }),
  alreadyReviewed: () =>
    new AppException(HttpStatus.CONFLICT, {
      code: 'Review.AlreadyReviewed',
      title: 'Already reviewed',
      detail: 'This booking has already been reviewed.',
    }),
  noWorker: () =>
    new AppException(HttpStatus.CONFLICT, {
      code: 'Review.NoWorker',
      title: 'No worker assigned',
      detail: 'This booking has no worker to review.',
    }),
  workerNotFound: () =>
    new AppException(HttpStatus.NOT_FOUND, {
      code: 'Review.WorkerNotFound',
      title: 'Worker not found',
      detail: 'No worker matches that id.',
    }),
  reviewNotFound: () =>
    new AppException(HttpStatus.NOT_FOUND, {
      code: 'Review.NotFound',
      title: 'Review not found',
      detail: 'No review matches that id.',
    }),
};
