import { Controller, Get, Post, Body, Patch, Param, Delete, Query } from '@nestjs/common';
import { PricingService } from './pricing.service.js';
import { CreatePriceDto } from './dto/create-price.dto.js';
import { UpdatePriceDto } from './dto/update-price.dto.js';
import { Roles, CurrentUser } from '../../common/decorators/index.js';
import { Role } from '../../common/types/roles.enum.js';
import { BigIntValidationPipe } from '../../common/pipes/bigint-validation.pipe.js';
import type { JwtPayload } from '../../common/types/jwt-payload.type.js';

@Controller('pricing')
@Roles(Role.SUPER_ADMIN, Role.ADMIN)
export class PricingController {
  constructor(private readonly pricingService: PricingService) {}

  @Post()
  setPrice(@Body() createPriceDto: CreatePriceDto, @CurrentUser() user: JwtPayload) {
    return this.pricingService.setPrice(createPriceDto, BigInt(user.sub));
  }

  @Get()
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER, Role.CASHIER)
  findAll(@CurrentUser() user: JwtPayload) {
    return this.pricingService.findAll(user.role);
  }

  @Get('resolve')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER, Role.CASHIER)
  resolvePrice(
    @Query('skuVariantId', BigIntValidationPipe) skuVariantId: bigint,
    @Query('channel') channel: string,
    @Query('quantity') quantity: string,
    @CurrentUser() user: JwtPayload,
  ) {
    const locationId = user.locationId ? BigInt(user.locationId) : null;
    return this.pricingService.resolvePrice(skuVariantId, locationId, channel, parseInt(quantity || '1', 10), user.role);
  }

  @Get('history/:skuVariantId')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER)
  getPriceHistory(@Param('skuVariantId', BigIntValidationPipe) skuVariantId: bigint) {
    return this.pricingService.getPriceHistory(skuVariantId);
  }

  @Get(':id')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER, Role.CASHIER)
  findOne(
    @Param('id', BigIntValidationPipe) id: bigint,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.pricingService.findOne(id, user.role);
  }

  @Patch(':id')
  update(
    @Param('id', BigIntValidationPipe) id: bigint,
    @Body() updatePriceDto: UpdatePriceDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.pricingService.update(id, updatePriceDto, BigInt(user.sub));
  }

  @Delete(':id')
  remove(
    @Param('id', BigIntValidationPipe) id: bigint,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.pricingService.remove(id, BigInt(user.sub));
  }
}
