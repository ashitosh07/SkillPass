import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../../../common/decorators';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';
import { BookingService } from '../application/booking.service';
import {
  AddPhotoDto,
  AddPhotoSchema,
  CancelDto,
  CancelSchema,
  CompleteDto,
  CompleteSchema,
  CreateBookingDto,
  CreateBookingSchema,
  DisputeDto,
  DisputeSchema,
  ListBookingsQueryDto,
  ListBookingsQuerySchema,
  RejectDto,
  RejectSchema,
  VerifyStartOtpDto,
  VerifyStartOtpSchema,
} from './dto';

@ApiTags('bookings')
@ApiBearerAuth()
@Controller({ path: 'bookings', version: '1' })
export class BookingsController {
  constructor(private readonly bookings: BookingService) {}

  @Post()
  @HttpCode(201)
  @ApiOperation({ summary: 'Create a booking for a chosen worker' })
  create(@CurrentUser() user: AuthUser, @Body(new ZodValidationPipe(CreateBookingSchema)) body: CreateBookingDto) {
    return this.bookings.create(user.userId, body);
  }

  @Get()
  @ApiOperation({ summary: 'List my bookings (role=customer|worker), paginated' })
  list(@CurrentUser() user: AuthUser, @Query(new ZodValidationPipe(ListBookingsQuerySchema)) q: ListBookingsQueryDto) {
    return this.bookings.listMine(user.userId, q.role, q.page, q.pageSize);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a booking (participants only)' })
  get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.bookings.get(user.userId, id);
  }

  @Post(':id/accept')
  @ApiOperation({ summary: 'Worker: accept the booking' })
  accept(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.bookings.accept(user.userId, id);
  }

  @Post(':id/reject')
  @ApiOperation({ summary: 'Worker: reject the booking' })
  reject(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body(new ZodValidationPipe(RejectSchema)) body: RejectDto) {
    return this.bookings.reject(user.userId, id, body.reason);
  }

  @Post(':id/enroute')
  @ApiOperation({ summary: 'Worker: mark en route' })
  enroute(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.bookings.enroute(user.userId, id);
  }

  @Post(':id/arrive')
  @ApiOperation({ summary: 'Worker: mark arrived' })
  arrive(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.bookings.arrive(user.userId, id);
  }

  @Post(':id/start-otp/request')
  @HttpCode(202)
  @ApiOperation({ summary: 'Worker: request the start OTP (delivered to the customer)' })
  requestStartOtp(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.bookings.requestStartOtp(user.userId, id);
  }

  @Post(':id/start-otp/verify')
  @ApiOperation({ summary: 'Worker: verify the start OTP → STARTED' })
  verifyStartOtp(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(VerifyStartOtpSchema)) body: VerifyStartOtpDto,
  ) {
    return this.bookings.verifyStartOtp(user.userId, id, body.code);
  }

  @Post(':id/photos')
  @HttpCode(201)
  @ApiOperation({ summary: 'Worker: add a before/after photo' })
  addPhoto(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body(new ZodValidationPipe(AddPhotoSchema)) body: AddPhotoDto) {
    return this.bookings.addPhoto(user.userId, id, body);
  }

  @Post(':id/complete')
  @ApiOperation({ summary: 'Worker: complete → awaiting customer approval' })
  complete(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body(new ZodValidationPipe(CompleteSchema)) body: CompleteDto) {
    return this.bookings.complete(user.userId, id, body.finalTotal);
  }

  @Post(':id/approve')
  @ApiOperation({ summary: 'Customer: approve the completed job' })
  approve(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.bookings.approve(user.userId, id);
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancel the booking (either participant)' })
  cancel(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body(new ZodValidationPipe(CancelSchema)) body: CancelDto) {
    return this.bookings.cancel(user.userId, id, body.reason);
  }

  @Post(':id/dispute')
  @ApiOperation({ summary: 'Raise a dispute for admin review (either participant, while awaiting approval)' })
  dispute(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body(new ZodValidationPipe(DisputeSchema)) body: DisputeDto) {
    return this.bookings.dispute(user.userId, id, body.reason);
  }
}
