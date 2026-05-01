import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { PriceSchedulerService } from './price-scheduler.service.js';
import { CreatePriceIncrementRuleDto } from './dto/create-price-increment-rule.dto.js';
import { UpdatePriceIncrementRuleDto } from './dto/update-price-increment-rule.dto.js';
import { Roles, CurrentUser } from '../../common/decorators/index.js';
import { Role } from '../../common/types/roles.enum.js';
import { BigIntValidationPipe } from '../../common/pipes/bigint-validation.pipe.js';
import type { JwtPayload } from '../../common/types/jwt-payload.type.js';

@Controller('price-scheduler')
@Roles(Role.SUPER_ADMIN, Role.ADMIN)
export class PriceSchedulerController {
  constructor(private readonly priceSchedulerService: PriceSchedulerService) {}

  @Post()
  create(@Body() dto: CreatePriceIncrementRuleDto, @CurrentUser() user: JwtPayload) {
    return this.priceSchedulerService.create(dto, BigInt(user.sub));
  }

  @Get()
  findAll() {
    return this.priceSchedulerService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', BigIntValidationPipe) id: bigint) {
    return this.priceSchedulerService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', BigIntValidationPipe) id: bigint,
    @Body() dto: UpdatePriceIncrementRuleDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.priceSchedulerService.update(id, dto, BigInt(user.sub));
  }

  @Delete(':id')
  remove(
    @Param('id', BigIntValidationPipe) id: bigint,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.priceSchedulerService.remove(id, BigInt(user.sub));
  }

  /** Manual trigger for testing — executes a single rule immediately */
  @Post(':id/execute')
  executeRule(@Param('id', BigIntValidationPipe) id: bigint) {
    return this.priceSchedulerService.executeRule(id);
  }
}
