import { HttpStatus } from '@nestjs/common';
import { BookingStatus } from '@prisma/client';
import { AppException } from '../../common/errors/app-exception';

export const BookingErrors = {
  notFound: () =>
    new AppException(HttpStatus.NOT_FOUND, {
      code: 'Booking.NotFound',
      title: 'Booking not found',
      detail: 'No booking matches that id.',
    }),
  forbidden: () =>
    new AppException(HttpStatus.FORBIDDEN, {
      code: 'Booking.Forbidden',
      title: 'Not your booking',
      detail: 'You are not a participant in this booking.',
    }),
  invalidTransition: (from: BookingStatus, to: BookingStatus) =>
    new AppException(HttpStatus.CONFLICT, {
      code: 'Booking.InvalidTransition',
      title: 'Invalid state change',
      detail: `A booking in ${from} cannot move to ${to}.`,
    }),
  serviceNotFound: () =>
    new AppException(HttpStatus.NOT_FOUND, {
      code: 'Booking.ServiceNotFound',
      title: 'Service not found',
      detail: 'No service matches that id.',
    }),
  workerNotFound: () =>
    new AppException(HttpStatus.NOT_FOUND, {
      code: 'Booking.WorkerNotFound',
      title: 'Worker not found',
      detail: 'No worker matches that id.',
    }),
  workerNotApproved: () =>
    new AppException(HttpStatus.UNPROCESSABLE_ENTITY, {
      code: 'Booking.WorkerNotApproved',
      title: 'Worker not approved',
      detail: 'This worker has not yet been approved and cannot accept bookings.',
    }),
  addressNotYours: () =>
    new AppException(HttpStatus.UNPROCESSABLE_ENTITY, {
      code: 'Booking.AddressNotYours',
      title: 'Invalid address',
      detail: 'That address does not belong to you.',
    }),
  otpInvalid: () =>
    new AppException(HttpStatus.BAD_REQUEST, {
      code: 'Booking.Otp.Invalid',
      title: 'Invalid start code',
      detail: 'The start code is invalid or has expired.',
    }),
  otpTooManyAttempts: () =>
    new AppException(HttpStatus.TOO_MANY_REQUESTS, {
      code: 'Booking.Otp.TooManyAttempts',
      title: 'Too many attempts',
      detail: 'Too many incorrect attempts. Ask the customer to request a new start code.',
    }),
  invalidPhotoState: () =>
    new AppException(HttpStatus.CONFLICT, {
      code: 'Booking.InvalidPhotoState',
      title: 'Cannot add photos now',
      detail: 'Photos can only be added while the job is in progress.',
    }),
};
