import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { SuppliersService } from './suppliers.service.js';
import { CreateSupplierDto } from './dto/create-supplier.dto.js';
import { UpdateSupplierDto } from './dto/update-supplier.dto.js';
import { Roles, CurrentUser } from '../../common/decorators/index.js';
import { Role } from '../../common/types/roles.enum.js';
import { BigIntValidationPipe } from '../../common/pipes/bigint-validation.pipe.js';
import type { JwtPayload } from '../../common/types/jwt-payload.type.js';

@Controller('suppliers')
@Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER)
export class SuppliersController {
  constructor(private readonly suppliersService: SuppliersService) {}

  @Post()
  create(@Body() createSupplierDto: CreateSupplierDto, @CurrentUser() user: JwtPayload) {
    return this.suppliersService.create(createSupplierDto, BigInt(user.sub));
  }

  @Get()
  findAll() {
    return this.suppliersService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', BigIntValidationPipe) id: bigint) {
    return this.suppliersService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', BigIntValidationPipe) id: bigint,
    @Body() updateSupplierDto: UpdateSupplierDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.suppliersService.update(id, updateSupplierDto, BigInt(user.sub));
  }

  @Delete(':id')
  @Roles(Role.SUPER_ADMIN)
  remove(
    @Param('id', BigIntValidationPipe) id: bigint,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.suppliersService.remove(id, BigInt(user.sub));
  }
}
