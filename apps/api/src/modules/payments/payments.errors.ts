import { HttpStatus } from '@nestjs/common';
import { AppException } from '../../common/errors/app-exception';

export const PaymentErrors = {
  bookingNotFound: () =>
    new AppException(HttpStatus.NOT_FOUND, {
      code: 'Payment.BookingNotFound',
      title: 'Booking not found',
      detail: 'No booking matches that id.',
    }),
  forbidden: () =>
    new AppException(HttpStatus.FORBIDDEN, {
      code: 'Payment.Forbidden',
      title: 'Not allowed',
      detail: 'You are not allowed to act on this booking payment.',
    }),
  amountUnavailable: () =>
    new AppException(HttpStatus.UNPROCESSABLE_ENTITY, {
      code: 'Payment.AmountUnavailable',
      title: 'No amount to charge',
      detail: 'This booking has no estimated or final amount yet.',
    }),
  notApproved: () =>
    new AppException(HttpStatus.CONFLICT, {
      code: 'Payment.NotApproved',
      title: 'Not approved',
      detail: 'The job must be completed and approved before the payment is released.',
    }),
  noAuthorizedPayment: () =>
    new AppException(HttpStatus.CONFLICT, {
      code: 'Payment.NoAuthorizedPayment',
      title: 'No held payment',
      detail: 'There is no authorized (escrow) payment to capture. Create a payment intent first.',
    }),
  noWorker: () =>
    new AppException(HttpStatus.CONFLICT, {
      code: 'Payment.NoWorker',
      title: 'No worker assigned',
      detail: 'This booking has no assigned worker to pay out.',
    }),
  invoiceNotFound: () =>
    new AppException(HttpStatus.NOT_FOUND, {
      code: 'Payment.InvoiceNotFound',
      title: 'Invoice not found',
      detail: 'No invoice has been generated for this booking yet.',
    }),
  notAWorker: () =>
    new AppException(HttpStatus.NOT_FOUND, {
      code: 'Payment.NotAWorker',
      title: 'No worker profile',
      detail: 'This account has no worker profile.',
    }),
};
