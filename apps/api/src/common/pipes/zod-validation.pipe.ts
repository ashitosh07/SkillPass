import { HttpStatus, Injectable, PipeTransform } from '@nestjs/common';
import { ZodType, ZodTypeDef } from 'zod';
import { AppException } from '../errors/app-exception';

/**
 * Validates and parses a request payload against a Zod schema.
 * On failure throws a 422 problem+json. Returns the typed, parsed value on success.
 * The schema's input type is intentionally `any` so schemas with `.default()` /
 * `.transform()` (where input ≠ output) are accepted.
 */
@Injectable()
export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T, ZodTypeDef, any>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      const detail = result.error.issues
        .map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`)
        .join('; ');
      throw new AppException(HttpStatus.UNPROCESSABLE_ENTITY, {
        code: 'Validation.Failed',
        title: 'Validation failed',
        detail,
      });
    }
    return result.data;
  }
}
