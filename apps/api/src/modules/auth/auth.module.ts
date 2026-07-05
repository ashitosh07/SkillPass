import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { JwtStrategy } from '../../common/auth/jwt.strategy';
import { AuthController } from './api/auth.controller';
import { MeController } from './api/me.controller';
import { GetMeService } from './application/get-me.service';
import { GoogleLoginService } from './application/google-login.service';
import { LogoutService } from './application/logout.service';
import {
  GOOGLE_VALIDATOR,
  OTP_SERVICE,
  SMS_SENDER,
  TOKEN_SERVICE,
  USER_REPOSITORY,
} from './application/ports';
import { RecordConsentService } from './application/record-consent.service';
import { RefreshTokenService } from './application/refresh-token.service';
import { RequestOtpService } from './application/request-otp.service';
import { VerifyOtpService } from './application/verify-otp.service';
import { GoogleTokenValidator } from './infrastructure/google-token.validator';
import { JwtTokenService } from './infrastructure/jwt-token.service';
import { LoggingSmsSender } from './infrastructure/logging-sms.sender';
import { PrismaUserRepository } from './infrastructure/prisma-user.repository';
import { RedisOtpService } from './infrastructure/redis-otp.service';

@Module({
  imports: [PassportModule, JwtModule.register({})],
  controllers: [AuthController, MeController],
  providers: [
    JwtStrategy,
    RequestOtpService,
    VerifyOtpService,
    GoogleLoginService,
    RefreshTokenService,
    LogoutService,
    GetMeService,
    RecordConsentService,
    { provide: USER_REPOSITORY, useClass: PrismaUserRepository },
    { provide: OTP_SERVICE, useClass: RedisOtpService },
    { provide: TOKEN_SERVICE, useClass: JwtTokenService },
    { provide: GOOGLE_VALIDATOR, useClass: GoogleTokenValidator },
    { provide: SMS_SENDER, useClass: LoggingSmsSender },
  ],
})
export class AuthModule {}
