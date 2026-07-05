import { Body, Controller, Get, HttpCode, Param, Patch, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser, Public } from '../../../common/decorators';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';
import { PublicProfileService } from '../application/public-profile.service';
import { RegisterWorkerService } from '../application/register-worker.service';
import { SubmitKycService } from '../application/submit-kyc.service';
import { WorkerProfileService } from '../application/worker-profile.service';
import {
  AddPortfolioDto,
  AddPortfolioSchema,
  AddSkillDto,
  AddSkillSchema,
  RegisterWorkerDto,
  RegisterWorkerSchema,
  SetAvailabilityDto,
  SetAvailabilitySchema,
  SubmitKycDto,
  SubmitKycSchema,
  UpdateProfileDto,
  UpdateProfileSchema,
} from './dto';

@ApiTags('workers')
@ApiBearerAuth()
@Controller({ path: 'workers', version: '1' })
export class WorkersController {
  constructor(
    private readonly registerWorker: RegisterWorkerService,
    private readonly profile: WorkerProfileService,
    private readonly kyc: SubmitKycService,
  ) {}

  @Post('register')
  @HttpCode(201)
  @ApiOperation({ summary: 'Register the current account as a worker' })
  register(@CurrentUser() user: AuthUser, @Body(new ZodValidationPipe(RegisterWorkerSchema)) body: RegisterWorkerDto) {
    return this.registerWorker.execute(user.userId, body);
  }

  @Get('me')
  @ApiOperation({ summary: "Get the current worker's profile" })
  getMe(@CurrentUser() user: AuthUser) {
    return this.profile.getMine(user.userId);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update profile (bio, pricing, radius, languages, availability flag)' })
  update(@CurrentUser() user: AuthUser, @Body(new ZodValidationPipe(UpdateProfileSchema)) body: UpdateProfileDto) {
    return this.profile.updateProfile(user.userId, body);
  }

  @Post('me/kyc')
  @HttpCode(202)
  @ApiOperation({ summary: 'Submit a KYC document (stored masked, never raw)' })
  submitKyc(@CurrentUser() user: AuthUser, @Body(new ZodValidationPipe(SubmitKycSchema)) body: SubmitKycDto) {
    return this.kyc.execute(user.userId, body);
  }

  @Get('me/kyc')
  @ApiOperation({ summary: 'List my KYC verifications (masked)' })
  listKyc(@CurrentUser() user: AuthUser) {
    return this.profile.listMyKyc(user.userId);
  }

  @Post('me/skills')
  @HttpCode(201)
  @ApiOperation({ summary: 'Add a skill to my profile' })
  addSkill(@CurrentUser() user: AuthUser, @Body(new ZodValidationPipe(AddSkillSchema)) body: AddSkillDto) {
    return this.profile.addSkill(user.userId, body.skillId);
  }

  @Put('me/availability')
  @ApiOperation({ summary: 'Replace my weekly availability slots' })
  setAvailability(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(SetAvailabilitySchema)) body: SetAvailabilityDto,
  ) {
    return this.profile.setAvailability(user.userId, body.slots);
  }

  @Post('me/portfolio')
  @HttpCode(201)
  @ApiOperation({ summary: 'Add a portfolio item (R2 media key)' })
  addPortfolio(@CurrentUser() user: AuthUser, @Body(new ZodValidationPipe(AddPortfolioSchema)) body: AddPortfolioDto) {
    return this.profile.addPortfolio(user.userId, body);
  }
}

@ApiTags('workers')
@Controller({ path: 'w', version: '1' })
export class PublicProfileController {
  constructor(private readonly publicProfile: PublicProfileService) {}

  @Public()
  @Get(':slug')
  @ApiOperation({ summary: 'Public worker profile / digital business card' })
  get(@Param('slug') slug: string) {
    return this.publicProfile.getBySlug(slug);
  }
}
