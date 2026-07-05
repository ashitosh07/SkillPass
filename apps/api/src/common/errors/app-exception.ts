import { HttpException } from '@nestjs/common';

export interface AppErrorBody {
  code: string;
  title: string;
  detail: string;
}

/**
 * A domain/application error carrying a stable machine code. Rendered as RFC-7807
 * problem+json by {@link AllExceptionsFilter}.
 */
export class AppException extends HttpException {
  constructor(status: number, body: AppErrorBody) {
    super(body, status);
  }
}
