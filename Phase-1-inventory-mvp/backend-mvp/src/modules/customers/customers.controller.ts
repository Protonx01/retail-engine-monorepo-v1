import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { CustomersService } from './customers.service.js';
import { CreateCustomerDto } from './dto/create-customer.dto.js';
import { UpdateCustomerDto } from './dto/update-customer.dto.js';
import { Roles, CurrentUser } from '../../common/decorators/index.js';
import { Role } from '../../common/types/roles.enum.js';
import { BigIntValidationPipe } from '../../common/pipes/bigint-validation.pipe.js';
import type { JwtPayload } from '../../common/types/jwt-payload.type.js';

@Controller('customers')
@Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER, Role.CASHIER)
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Post()
  create(@Body() createCustomerDto: CreateCustomerDto, @CurrentUser() user: JwtPayload) {
    return this.customersService.create(createCustomerDto, BigInt(user.sub));
  }

  @Get()
  findAll() {
    return this.customersService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', BigIntValidationPipe) id: bigint) {
    return this.customersService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', BigIntValidationPipe) id: bigint,
    @Body() updateCustomerDto: UpdateCustomerDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.customersService.update(id, updateCustomerDto, BigInt(user.sub));
  }

  @Delete(':id')
  @Roles(Role.SUPER_ADMIN)
  remove(
    @Param('id', BigIntValidationPipe) id: bigint,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.customersService.remove(id, BigInt(user.sub));
  }
}
