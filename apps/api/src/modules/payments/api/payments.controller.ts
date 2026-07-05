import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../../../common/decorators';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';
import { PaymentService } from '../application/payment.service';
import { PaymentIntentDto, PaymentIntentSchema, PayoutsQueryDto, PayoutsQuerySchema } from './dto';

@ApiTags('payments')
@ApiBearerAuth()
@Controller({ version: '1' })
export class PaymentsController {
  constructor(private readonly payments: PaymentService) {}

  @Post('bookings/:id/payment/intent')
  @ApiOperation({ summary: 'Customer: authorize (escrow-hold) payment for a booking' })
  intent(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(PaymentIntentSchema)) body: PaymentIntentDto,
  ) {
    return this.payments.createIntent(user.userId, id, body.method);
  }

  @Post('bookings/:id/payment/capture')
  @ApiOperation({ summary: 'Customer: release escrow after approval → invoice, payout, PAID' })
  capture(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.payments.capture(user.userId, id);
  }

  @Get('bookings/:id/invoice')
  @ApiOperation({ summary: 'Get the booking invoice (participants only)' })
  invoice(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.payments.getInvoice(user.userId, id);
  }

  @Get('workers/me/wallet')
  @ApiOperation({ summary: 'Worker: wallet balance + ledger' })
  wallet(@CurrentUser() user: AuthUser) {
    return this.payments.getWallet(user.userId);
  }

  @Get('workers/me/payouts')
  @ApiOperation({ summary: 'Worker: payouts, paginated' })
  payouts(@CurrentUser() user: AuthUser, @Query(new ZodValidationPipe(PayoutsQuerySchema)) q: PayoutsQueryDto) {
    return this.payments.getPayouts(user.userId, q.page, q.pageSize);
  }
}
