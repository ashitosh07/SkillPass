import { Body, Controller, Get, HttpCode, Param, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../../../common/decorators';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';
import { NotificationService } from '../application/notification.service';
import {
  ListNotificationsQueryDto,
  ListNotificationsQuerySchema,
  SetPreferenceDto,
  SetPreferenceSchema,
} from './dto';

@ApiTags('notifications')
@ApiBearerAuth()
@Controller({ version: '1' })
export class NotificationsController {
  constructor(private readonly notifications: NotificationService) {}

  @Get('notifications')
  @ApiOperation({ summary: 'My in-app notification center' })
  list(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(ListNotificationsQuerySchema)) q: ListNotificationsQueryDto,
  ) {
    return this.notifications.list(user.userId, q.page, q.pageSize);
  }

  @Post('notifications/:id/read')
  @HttpCode(204)
  @ApiOperation({ summary: 'Mark a notification read' })
  async markRead(@CurrentUser() user: AuthUser, @Param('id') id: string): Promise<void> {
    await this.notifications.markRead(user.userId, id);
  }

  @Get('me/notification-preferences')
  @ApiOperation({ summary: 'My channel preferences' })
  getPrefs(@CurrentUser() user: AuthUser) {
    return this.notifications.getPreferences(user.userId);
  }

  @Put('me/notification-preferences')
  @ApiOperation({ summary: 'Set a channel preference' })
  async setPrefs(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(SetPreferenceSchema)) body: SetPreferenceDto,
  ) {
    await this.notifications.setPreference(user.userId, body.channel, body.isEnabled);
    return { ok: true };
  }
}
