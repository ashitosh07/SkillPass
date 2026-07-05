import { Injectable, Logger } from '@nestjs/common';
import { ISmsSender } from '../application/ports';

/**
 * Dev SMS sender — logs the message instead of sending. Superseded by the
 * notifications module's BSP (Gupshup/Twilio) adapter in Phase 2.
 */
@Injectable()
export class LoggingSmsSender implements ISmsSender {
  private readonly logger = new Logger('SmsSender');

  async send(phoneE164: string, message: string): Promise<void> {
    this.logger.log(`[DEV SMS] to=${phoneE164} :: ${message}`);
  }
}
