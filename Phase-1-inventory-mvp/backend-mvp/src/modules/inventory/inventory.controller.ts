import { Controller, Get, Post, Body, Query, DefaultValuePipe, ParseIntPipe } from '@nestjs/common';
import { InventoryService } from './inventory.service.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { Role } from '../../common/types/roles.enum.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Decimal } from '@prisma/inventory-client/runtime/library';

class SetThresholdDto {
  skuVariantId!: string;
  locationId!: string;
  thresholdQuantity!: string;
}

@Controller('inventory')
@Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER)
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get('stock')
  async getStock(
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Query('take', new DefaultValuePipe(50), ParseIntPipe) take: number,
    @Query('skuVariantId') skuVariantId?: string,
    @Query('locationId') locationId?: string,
    @CurrentUser('locationId') userLocationId?: bigint | null,
  ) {
    return this.inventoryService.findStock(
      skip,
      take,
      skuVariantId ? BigInt(skuVariantId) : undefined,
      locationId ? BigInt(locationId) : undefined,
      userLocationId,
    );
  }

  @Get('alerts')
  async getAlerts(
    @Query('status') status?: string,
    @CurrentUser('locationId') userLocationId?: bigint | null,
  ) {
    return this.inventoryService.findAlerts(status, userLocationId);
  }

  @Post('thresholds')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER)
  async setThreshold(@Body() dto: SetThresholdDto, @CurrentUser('id') userId: bigint) {
    return this.inventoryService.setThreshold({
      skuVariantId: BigInt(dto.skuVariantId),
      locationId: BigInt(dto.locationId),
      thresholdQuantity: new Decimal(dto.thresholdQuantity),
      createdBy: userId,
    });
  }
}
