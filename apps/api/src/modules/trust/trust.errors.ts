import { HttpStatus } from '@nestjs/common';
import { AppException } from '../../common/errors/app-exception';

export const TrustErrors = {
  workerNotFound: () =>
    new AppException(HttpStatus.NOT_FOUND, {
      code: 'Trust.Worker.NotFound',
      title: 'Worker not found',
      detail: 'No worker matches that id.',
    }),
};
