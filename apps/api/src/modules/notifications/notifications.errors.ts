import { HttpStatus } from '@nestjs/common';
import { AppException } from '../../common/errors/app-exception';

export const NotificationErrors = {
  notFound: () =>
    new AppException(HttpStatus.NOT_FOUND, {
      code: 'Notification.NotFound',
      title: 'Notification not found',
      detail: 'No notification matches that id for this user.',
    }),
};
