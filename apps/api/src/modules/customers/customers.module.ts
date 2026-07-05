import { Module } from '@nestjs/common';
import { CustomersController } from './api/customers.controller';
import { CustomerService } from './application/customer.service';
import { CUSTOMER_REPOSITORY } from './application/ports';
import { PrismaCustomerRepository } from './infrastructure/prisma-customer.repository';

@Module({
  controllers: [CustomersController],
  providers: [CustomerService, { provide: CUSTOMER_REPOSITORY, useClass: PrismaCustomerRepository }],
  exports: [CustomerService],
})
export class CustomersModule {}
