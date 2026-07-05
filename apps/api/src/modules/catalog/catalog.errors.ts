import { HttpStatus } from '@nestjs/common';
import { AppException } from '../../common/errors/app-exception';

export const CatalogErrors = {
  categoryNotFound: () =>
    new AppException(HttpStatus.NOT_FOUND, {
      code: 'Catalog.Category.NotFound',
      title: 'Category not found',
      detail: 'No category matches that slug.',
    }),
  serviceNotFound: () =>
    new AppException(HttpStatus.NOT_FOUND, {
      code: 'Catalog.Service.NotFound',
      title: 'Service not found',
      detail: 'No service matches that id.',
    }),
  rateCardNotFound: () =>
    new AppException(HttpStatus.NOT_FOUND, {
      code: 'Catalog.RateCard.NotFound',
      title: 'No price available',
      detail: 'No rate card is configured for this service and city yet.',
    }),
};
