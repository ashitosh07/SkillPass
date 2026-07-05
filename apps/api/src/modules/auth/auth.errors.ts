import { HttpStatus } from '@nestjs/common';
import { AppException } from '../../common/errors/app-exception';

/** Catalogued, stable failures for the auth module. */
export const AuthErrors = {
  otpInvalid: () =>
    new AppException(HttpStatus.BAD_REQUEST, {
      code: 'Auth.Otp.Invalid',
      title: 'Invalid code',
      detail: 'The verification code is invalid or has expired.',
    }),
  otpTooManyRequests: () =>
    new AppException(HttpStatus.TOO_MANY_REQUESTS, {
      code: 'Auth.Otp.TooManyRequests',
      title: 'Too many requests',
      detail: 'Too many code requests. Please wait before retrying.',
    }),
  otpTooManyAttempts: () =>
    new AppException(HttpStatus.TOO_MANY_REQUESTS, {
      code: 'Auth.Otp.TooManyAttempts',
      title: 'Too many attempts',
      detail: 'Too many incorrect attempts. Request a new code.',
    }),
  invalidRefresh: () =>
    new AppException(HttpStatus.UNAUTHORIZED, {
      code: 'Auth.Token.InvalidRefresh',
      title: 'Invalid refresh token',
      detail: 'The refresh token is invalid, expired or revoked.',
    }),
  invalidGoogleToken: () =>
    new AppException(HttpStatus.UNAUTHORIZED, {
      code: 'Auth.Google.Invalid',
      title: 'Invalid Google token',
      detail: 'The Google identity token could not be verified.',
    }),
  userNotFound: () =>
    new AppException(HttpStatus.NOT_FOUND, {
      code: 'Auth.User.NotFound',
      title: 'User not found',
      detail: 'No user matches the supplied credentials.',
    }),
  userInactive: () =>
    new AppException(HttpStatus.FORBIDDEN, {
      code: 'Auth.User.Inactive',
      title: 'Account inactive',
      detail: 'This account is suspended or banned and cannot sign in.',
    }),
  roleNotConfigured: () =>
    new AppException(HttpStatus.INTERNAL_SERVER_ERROR, {
      code: 'Auth.Role.NotConfigured',
      title: 'Configuration error',
      detail: 'A required role is not configured. Contact support.',
    }),
};
