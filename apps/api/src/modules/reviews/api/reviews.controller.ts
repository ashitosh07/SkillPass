import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser, Public } from '../../../common/decorators';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';
import { ReviewService } from '../application/review.service';
import { CreateReviewDto, CreateReviewSchema } from './dto';

@ApiTags('reviews')
@Controller({ version: '1' })
export class ReviewsController {
  constructor(private readonly reviews: ReviewService) {}

  @ApiBearerAuth()
  @Post('bookings/:id/review')
  @HttpCode(201)
  @ApiOperation({ summary: 'Customer: review a completed booking (verified bookings only)' })
  create(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(CreateReviewSchema)) body: CreateReviewDto,
  ) {
    return this.reviews.create(user.userId, id, body);
  }

  @Public()
  @Get('workers/:id/reviews')
  @ApiOperation({ summary: "A worker's published reviews + rating summary" })
  list(@Param('id') id: string) {
    return this.reviews.listForWorker(id);
  }
}
