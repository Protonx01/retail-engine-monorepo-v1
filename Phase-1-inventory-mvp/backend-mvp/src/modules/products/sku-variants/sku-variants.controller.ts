import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { SkuVariantsService } from './sku-variants.service.js';
import { CreateSkuVariantDto } from './dto/create-sku-variant.dto.js';
import { UpdateSkuVariantDto } from './dto/update-sku-variant.dto.js';
import { Roles, CurrentUser } from '../../../common/decorators/index.js';
import { Role } from '../../../common/types/roles.enum.js';
import { BigIntValidationPipe } from '../../../common/pipes/bigint-validation.pipe.js';
import type { JwtPayload } from '../../../common/types/jwt-payload.type.js';

@Controller('sku-variants')
@Roles(Role.SUPER_ADMIN, Role.ADMIN)
export class SkuVariantsController {
  constructor(private readonly skuVariantsService: SkuVariantsService) {}

  @Post()
  create(@Body() createSkuVariantDto: CreateSkuVariantDto, @CurrentUser() user: JwtPayload) {
    return this.skuVariantsService.create(createSkuVariantDto, BigInt(user.sub));
  }

  @Get()
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER, Role.CASHIER)
  findAll() {
    return this.skuVariantsService.findAll();
  }

  @Get(':id')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER, Role.CASHIER)
  findOne(@Param('id', BigIntValidationPipe) id: bigint) {
    return this.skuVariantsService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', BigIntValidationPipe) id: bigint,
    @Body() updateSkuVariantDto: UpdateSkuVariantDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.skuVariantsService.update(id, updateSkuVariantDto, BigInt(user.sub));
  }

  @Delete(':id')
  remove(
    @Param('id', BigIntValidationPipe) id: bigint,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.skuVariantsService.remove(id, BigInt(user.sub));
  }
}
