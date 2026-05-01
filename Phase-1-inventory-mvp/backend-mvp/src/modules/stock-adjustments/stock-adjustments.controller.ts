import { Controller, Post, Body, Get, Param, Query, DefaultValuePipe, ParseIntPipe } from '@nestjs/common';
import { StockAdjustmentsService } from './stock-adjustments.service.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { Role } from '../../common/types/roles.enum.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { BigIntValidationPipe } from '../../common/pipes/bigint-validation.pipe.js';

class CreateAdjustmentDto {
  locationId!: string;
  reason!: string;
  notes?: string;
  items!: { skuVariantId: string; quantityBefore: string; quantityChange: string; quantityAfter: string }[];
}

@Controller('stock-adjustments')
@Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER)
export class StockAdjustmentsController {
  constructor(private readonly adjustmentsService: StockAdjustmentsService) {}

  @Post()
  async createAdjustment(@Body() dto: CreateAdjustmentDto, @CurrentUser('id') userId: bigint) {
    const items = dto.items.map(i => ({
      skuVariantId: BigInt(i.skuVariantId),
      quantityBefore: i.quantityBefore,
      quantityChange: i.quantityChange,
      quantityAfter: i.quantityAfter,
    }));
    return this.adjustmentsService.createAdjustment(
      BigInt(dto.locationId),
      dto.reason,
      dto.notes,
      items,
      userId
    );
  }

  @Post(':id/approve')
  async approveAdjustment(
    @Param('id', BigIntValidationPipe) id: bigint,
    @CurrentUser('id') userId: bigint,
    @CurrentUser('role') userRole: string,
  ) {
    return this.adjustmentsService.approveAdjustment(id, userId, userRole);
  }

  @Post(':id/apply')
  async applyAdjustment(@Param('id', BigIntValidationPipe) id: bigint, @CurrentUser('id') userId: bigint) {
    return this.adjustmentsService.applyAdjustment(id, userId);
  }

  @Get()
  async findAll(
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Query('take', new DefaultValuePipe(50), ParseIntPipe) take: number,
    @Query('status') status?: string,
    @CurrentUser('locationId') userLocationId?: bigint | null,
  ) {
    return this.adjustmentsService.findAll(skip, take, status, userLocationId);
  }
}
