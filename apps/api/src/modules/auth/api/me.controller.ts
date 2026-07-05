import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../../../common/decorators';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';
import { GetMeService } from '../application/get-me.service';
import { RecordConsentService } from '../application/record-consent.service';
import { ConsentDto, ConsentSchema } from './dto';

@ApiTags('me')
@ApiBearerAuth()
@Controller({ path: 'me', version: '1' })
export class MeController {
  constructor(
    private readonly getMe: GetMeService,
    private readonly recordConsent: RecordConsentService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get the current authenticated user' })
  getMeHandler(@CurrentUser() user: AuthUser) {
    return this.getMe.execute(user.userId);
  }

  @Post('consent')
  @HttpCode(204)
  @ApiOperation({ summary: 'Record a DPDP consent decision' })
  async consentHandler(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(ConsentSchema)) body: ConsentDto,
  ): Promise<void> {
    await this.recordConsent.execute({ userId: user.userId, ...body });
  }
}
