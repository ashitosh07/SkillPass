import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthUser, CurrentUser } from '../../../common/decorators';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe';
import { CustomerService } from '../application/customer.service';
import { AddAddressDto, AddAddressSchema } from './dto';

@ApiTags('customers')
@ApiBearerAuth()
@Controller({ path: 'customers/me', version: '1' })
export class CustomersController {
  constructor(private readonly customers: CustomerService) {}

  @Get()
  @ApiOperation({ summary: 'Get (or lazily create) my customer profile' })
  getMe(@CurrentUser() user: AuthUser) {
    return this.customers.getMe(user.userId);
  }

  @Get('addresses')
  @ApiOperation({ summary: 'List my saved addresses' })
  listAddresses(@CurrentUser() user: AuthUser) {
    return this.customers.listAddresses(user.userId);
  }

  @Post('addresses')
  @HttpCode(201)
  @ApiOperation({ summary: 'Add an address' })
  addAddress(@CurrentUser() user: AuthUser, @Body(new ZodValidationPipe(AddAddressSchema)) body: AddAddressDto) {
    return this.customers.addAddress(user.userId, body);
  }

  @Delete('addresses/:id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete an address' })
  async deleteAddress(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    await this.customers.deleteAddress(user.userId, id);
  }

  @Put('addresses/:id/default')
  @HttpCode(204)
  @ApiOperation({ summary: 'Set an address as default' })
  async setDefault(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    await this.customers.setDefaultAddress(user.userId, id);
  }

  @Get('favourites')
  @ApiOperation({ summary: 'List my favourite workers' })
  listFavourites(@CurrentUser() user: AuthUser) {
    return this.customers.listFavourites(user.userId);
  }

  @Put('favourites/:workerId')
  @HttpCode(204)
  @ApiOperation({ summary: 'Add a worker to favourites' })
  async addFavourite(@CurrentUser() user: AuthUser, @Param('workerId') workerId: string) {
    await this.customers.addFavourite(user.userId, workerId);
  }

  @Delete('favourites/:workerId')
  @HttpCode(204)
  @ApiOperation({ summary: 'Remove a worker from favourites' })
  async removeFavourite(@CurrentUser() user: AuthUser, @Param('workerId') workerId: string) {
    await this.customers.removeFavourite(user.userId, workerId);
  }
}
