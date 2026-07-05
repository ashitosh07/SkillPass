import { Injectable } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { IPaymentGateway } from '../application/ports';

/**
 * Dev payment gateway — simulates order creation. In production this is the
 * Razorpay adapter (order + webhook-authoritative capture) behind the same port.
 */
@Injectable()
export class DevPaymentGateway implements IPaymentGateway {
  async createOrder(_amount: number): Promise<{ gatewayOrderId: string }> {
    return { gatewayOrderId: `order_dev_${randomBytes(8).toString('hex')}` };
  }
}
