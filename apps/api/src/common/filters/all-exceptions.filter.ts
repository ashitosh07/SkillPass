import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { AppException } from '../errors/app-exception';

/** Renders every thrown error as RFC-7807 `application/problem+json`. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'Server.Error';
    let title = 'Internal Server Error';
    let detail = 'An unexpected error occurred.';

    if (exception instanceof AppException) {
      status = exception.getStatus();
      const body = exception.getResponse() as Partial<{ code: string; title: string; detail: string }>;
      code = body.code ?? code;
      title = body.title ?? title;
      detail = body.detail ?? exception.message;
    } else if (exception instanceof HttpException) {
      status = exception.getStatus();
      title = exception.name;
      code = `Http.${status}`;
      const response = exception.getResponse() as unknown;
      if (typeof response === 'string') {
        detail = response;
      } else if (response && typeof response === 'object') {
        const message = (response as { message?: unknown }).message;
        detail = Array.isArray(message) ? message.join('; ') : String(message ?? title);
      }
    } else {
      this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    }

    res
      .status(status)
      .type('application/problem+json')
      .json({
        type: `https://skillpass.in/errors/${code}`,
        title,
        status,
        code,
        detail,
        instance: req.url,
        traceId: (req.headers['x-request-id'] as string) ?? undefined,
      });
  }
}
