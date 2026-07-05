import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../common/decorators';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';
import { GoogleLoginService } from '../application/google-login.service';
import { LogoutService } from '../application/logout.service';
import { RefreshTokenService } from '../application/refresh-token.service';
import { RequestOtpService } from '../application/request-otp.service';
import { VerifyOtpService } from '../application/verify-otp.service';
import {
  GoogleLoginDto,
  GoogleLoginSchema,
  LogoutDto,
  LogoutSchema,
  RefreshDto,
  RefreshSchema,
  RequestOtpDto,
  RequestOtpSchema,
  VerifyOtpDto,
  VerifyOtpSchema,
} from './dto';

@ApiTags('auth')
@Controller({ path: 'auth', version: '1' })
export class AuthController {
  constructor(
    private readonly requestOtp: RequestOtpService,
    private readonly verifyOtp: VerifyOtpService,
    private readonly googleLogin: GoogleLoginService,
    private readonly refreshToken: RefreshTokenService,
    private readonly logout: LogoutService,
  ) {}

  @Public()
  @Post('otp/request')
  @HttpCode(202)
  @ApiOperation({ summary: 'Request a phone OTP' })
  requestOtpHandler(@Body(new ZodValidationPipe(RequestOtpSchema)) body: RequestOtpDto) {
    return this.requestOtp.execute(body.phone);
  }

  @Public()
  @Post('otp/verify')
  @HttpCode(200)
  @ApiOperation({ summary: 'Verify an OTP and sign in / register' })
  verifyOtpHandler(@Body(new ZodValidationPipe(VerifyOtpSchema)) body: VerifyOtpDto) {
    return this.verifyOtp.execute(body);
  }

  @Public()
  @Post('google')
  @HttpCode(200)
  @ApiOperation({ summary: 'Sign in with a Google ID token' })
  googleHandler(@Body(new ZodValidationPipe(GoogleLoginSchema)) body: GoogleLoginDto) {
    return this.googleLogin.execute(body);
  }

  @Public()
  @Post('refresh')
  @HttpCode(200)
  @ApiOperation({ summary: 'Rotate a refresh token' })
  refreshHandler(@Body(new ZodValidationPipe(RefreshSchema)) body: RefreshDto) {
    return this.refreshToken.execute(body);
  }

  @Public()
  @Post('logout')
  @HttpCode(204)
  @ApiOperation({ summary: 'Revoke a refresh token' })
  async logoutHandler(@Body(new ZodValidationPipe(LogoutSchema)) body: LogoutDto): Promise<void> {
    await this.logout.execute(body.refreshToken);
  }
}
