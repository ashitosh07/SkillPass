import { HttpStatus } from '@nestjs/common';
import { AppException } from '../../common/errors/app-exception';

export const WorkerErrors = {
  alreadyRegistered: () =>
    new AppException(HttpStatus.CONFLICT, {
      code: 'Worker.AlreadyRegistered',
      title: 'Already a worker',
      detail: 'This account already has a worker profile.',
    }),
  notAWorker: () =>
    new AppException(HttpStatus.NOT_FOUND, {
      code: 'Worker.NotAWorker',
      title: 'No worker profile',
      detail: 'This account has no worker profile. Register as a worker first.',
    }),
  profileNotFound: () =>
    new AppException(HttpStatus.NOT_FOUND, {
      code: 'Worker.ProfileNotFound',
      title: 'Profile not found',
      detail: 'No public worker profile matches that link.',
    }),
  skillNotFound: () =>
    new AppException(HttpStatus.NOT_FOUND, {
      code: 'Worker.SkillNotFound',
      title: 'Skill not found',
      detail: 'No skill matches that id.',
    }),
  invalidKyc: (detail: string) =>
    new AppException(HttpStatus.UNPROCESSABLE_ENTITY, {
      code: 'Worker.Kyc.Invalid',
      title: 'Invalid KYC input',
      detail,
    }),
};
