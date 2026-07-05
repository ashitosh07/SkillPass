import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../common/decorators';
import { TrustService } from '../application/trust.service';

@ApiTags('trust')
@Controller({ version: '1' })
export class TrustController {
  constructor(private readonly trust: TrustService) {}

  @Public()
  @Get('workers/:id/trust')
  @ApiOperation({ summary: 'Explainable Trust Score breakdown for a worker' })
  get(@Param('id') id: string) {
    return this.trust.getBreakdown(id);
  }
}
