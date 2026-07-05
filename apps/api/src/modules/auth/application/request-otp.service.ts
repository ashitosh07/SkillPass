import { Inject, Injectable } from '@nestjs/common';
import { IOtpService, OTP_SERVICE, OtpChallenge } from './ports';

@Injectable()
export class RequestOtpService {
  constructor(@Inject(OTP_SERVICE) private readonly otp: IOtpService) {}

  execute(phone: string): Promise<OtpChallenge> {
    return this.otp.request(phone);
  }
}
