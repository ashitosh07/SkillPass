import { HttpStatus } from '@nestjs/common';
import { AppException } from '../../common/errors/app-exception';

export const CustomerErrors = {
  addressNotFound: () =>
    new AppException(HttpStatus.NOT_FOUND, {
      code: 'Customer.Address.NotFound',
      title: 'Address not found',
      detail: 'No address with that id belongs to you.',
    }),
  workerNotFound: () =>
    new AppException(HttpStatus.NOT_FOUND, {
      code: 'Customer.Worker.NotFound',
      title: 'Worker not found',
      detail: 'No worker matches that id.',
    }),
};
