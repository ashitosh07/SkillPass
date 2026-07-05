import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser, Roles } from '../../../common/decorators';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';
import { AdminDisputesService } from '../application/admin-disputes.service';
import { AdminReviewsService } from '../application/admin-reviews.service';
import { AdminWorkersService } from '../application/admin-workers.service';
import { AuditLogService } from '../application/audit-log.service';
import {
  AuditLogQueryDto,
  AuditLogQuerySchema,
  PageQueryDto,
  PageQuerySchema,
  RejectWorkerDto,
  RejectWorkerSchema,
  ResolveDisputeDto,
  ResolveDisputeSchema,
  WorkerStatusQueryDto,
  WorkerStatusQuerySchema,
} from './dto';

@ApiTags('admin')
@ApiBearerAuth()
@Roles('Admin')
@Controller({ path: 'admin', version: '1' })
export class AdminController {
  constructor(
    private readonly workers: AdminWorkersService,
    private readonly disputes: AdminDisputesService,
    private readonly reviews: AdminReviewsService,
    private readonly auditLogs: AuditLogService,
  ) {}

  // --- worker approval -------------------------------------------------

  @Get('workers')
  @ApiOperation({ summary: 'List workers by onboarding status (default: SUBMITTED), paginated' })
  listWorkers(@Query(new ZodValidationPipe(WorkerStatusQuerySchema)) q: WorkerStatusQueryDto) {
    return this.workers.listByStatus(q.status, q.page, q.pageSize);
  }

  @Post('workers/:id/approve')
  @ApiOperation({ summary: 'Approve a worker — they can now be booked' })
  approveWorker(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.workers.approve(user.userId, id);
  }

  @Post('workers/:id/reject')
  @ApiOperation({ summary: 'Reject a worker application' })
  rejectWorker(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(RejectWorkerSchema)) body: RejectWorkerDto,
  ) {
    return this.workers.reject(user.userId, id, body.reason);
  }

  // --- disputes ----------------------------------------------------------

  @Get('disputes')
  @ApiOperation({ summary: 'List open (DISPUTED) bookings, paginated' })
  listDisputes(@Query(new ZodValidationPipe(PageQuerySchema)) q: PageQueryDto) {
    return this.disputes.listOpen(q.page, q.pageSize);
  }

  @Post('bookings/:id/resolve-dispute')
  @ApiOperation({ summary: 'Resolve a dispute in the worker’s or the customer’s favour' })
  resolveDispute(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(ResolveDisputeSchema)) body: ResolveDisputeDto,
  ) {
    return this.disputes.resolve(user.userId, id, body.resolution, body.note);
  }

  // --- review moderation ---------------------------------------------------

  @Get('reviews')
  @ApiOperation({ summary: 'List all reviews for moderation' })
  listReviews(@Query(new ZodValidationPipe(PageQuerySchema)) q: PageQueryDto) {
    return this.reviews.list(q.page, q.pageSize);
  }

  @Post('reviews/:id/hide')
  @HttpCode(204)
  @ApiOperation({ summary: 'Hide a review (fraud/abuse)' })
  async hideReview(@CurrentUser() user: AuthUser, @Param('id') id: string): Promise<void> {
    await this.reviews.hide(user.userId, id);
  }

  @Post('reviews/:id/restore')
  @HttpCode(204)
  @ApiOperation({ summary: 'Restore a hidden review' })
  async restoreReview(@CurrentUser() user: AuthUser, @Param('id') id: string): Promise<void> {
    await this.reviews.restore(user.userId, id);
  }

  // --- audit log -----------------------------------------------------------

  @Get('audit-logs')
  @ApiOperation({ summary: 'Append-only audit log of admin actions' })
  listAuditLogs(@Query(new ZodValidationPipe(AuditLogQuerySchema)) q: AuditLogQueryDto) {
    return this.auditLogs.list(q.entityType, q.entityId, q.page, q.pageSize);
  }
}
