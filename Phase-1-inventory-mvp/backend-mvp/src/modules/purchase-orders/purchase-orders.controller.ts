import { Controller, Post, Body, Get, Param, Query, DefaultValuePipe, ParseIntPipe } from '@nestjs/common';
import { PurchaseOrdersService } from './purchase-orders.service.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { Role } from '../../common/types/roles.enum.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { BigIntValidationPipe } from '../../common/pipes/bigint-validation.pipe.js';

class CreatePoDto {
  supplierId!: string;
  destinationLocationId!: string;
  expectedDeliveryDate?: Date;
  notes?: string;
  items!: { skuVariantId: string; orderedQuantity: string; unitCost: string }[];
}

class CreateGrnDto {
  purchaseOrderId!: string;
  supplierInvoiceNumber?: string;
  notes?: string;
  items!: { purchaseOrderItemId: string; skuVariantId: string; receivedQuantity: string; unitCost: string }[];
}

@Controller('purchase-orders')
@Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER)
export class PurchaseOrdersController {
  constructor(private readonly poService: PurchaseOrdersService) {}

  @Post()
  async createPo(@Body() dto: CreatePoDto, @CurrentUser('id') userId: bigint) {
    const items = dto.items.map(i => ({
      skuVariantId: BigInt(i.skuVariantId),
      orderedQuantity: i.orderedQuantity,
      unitCost: i.unitCost,
    }));
    return this.poService.createPo(
      BigInt(dto.supplierId),
      BigInt(dto.destinationLocationId),
      dto.expectedDeliveryDate ? new Date(dto.expectedDeliveryDate) : undefined,
      dto.notes,
      items,
      userId
    );
  }

  @Post(':id/confirm')
  async confirmPo(@Param('id', BigIntValidationPipe) id: bigint, @CurrentUser('id') userId: bigint) {
    return this.poService.confirmPo(id, userId);
  }

  @Get()
  async findAll(
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Query('take', new DefaultValuePipe(50), ParseIntPipe) take: number,
    @Query('status') status?: string,
    @CurrentUser('locationId') userLocationId?: bigint | null,
  ) {
    return this.poService.findAllPos(skip, take, status, userLocationId);
  }

  @Post('grn')
  async createGrn(@Body() dto: CreateGrnDto, @CurrentUser('id') userId: bigint) {
    const items = dto.items.map(i => ({
      purchaseOrderItemId: BigInt(i.purchaseOrderItemId),
      skuVariantId: BigInt(i.skuVariantId),
      receivedQuantity: i.receivedQuantity,
      unitCost: i.unitCost,
    }));
    return this.poService.createGrn(
      BigInt(dto.purchaseOrderId),
      dto.supplierInvoiceNumber,
      dto.notes,
      items,
      userId
    );
  }

  @Post('grn/:id/confirm')
  async confirmGrn(@Param('id', BigIntValidationPipe) id: bigint, @CurrentUser('id') userId: bigint) {
    return this.poService.confirmGrn(id, userId);
  }
}
