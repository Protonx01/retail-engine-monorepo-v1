import { Controller, Post, Body, Get, Param, Query, DefaultValuePipe, ParseIntPipe } from '@nestjs/common';
import { StockTransfersService } from './stock-transfers.service.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { Role } from '../../common/types/roles.enum.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { BigIntValidationPipe } from '../../common/pipes/bigint-validation.pipe.js';

class CreateTransferDto {
  fromLocationId!: string;
  toLocationId!: string;
  notes?: string;
  items!: { skuVariantId: string; requestedQuantity: string }[];
}

class DispatchTransferDto {
  items!: { id: string; dispatchedQuantity: string }[];
}

class CompleteTransferDto {
  items!: { id: string; receivedQuantity: string }[];
}

@Controller('stock-transfers')
@Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER)
export class StockTransfersController {
  constructor(private readonly transfersService: StockTransfersService) {}

  @Post()
  async createTransfer(@Body() dto: CreateTransferDto, @CurrentUser('id') userId: bigint) {
    const items = dto.items.map(i => ({
      skuVariantId: BigInt(i.skuVariantId),
      requestedQuantity: i.requestedQuantity,
    }));
    return this.transfersService.createTransfer(
      BigInt(dto.fromLocationId),
      BigInt(dto.toLocationId),
      dto.notes,
      items,
      userId
    );
  }

  @Post(':id/approve')
  async approveTransfer(@Param('id', BigIntValidationPipe) id: bigint, @CurrentUser('id') userId: bigint) {
    return this.transfersService.approveTransfer(id, userId);
  }

  @Post(':id/dispatch')
  async dispatchTransfer(
    @Param('id', BigIntValidationPipe) id: bigint,
    @Body() dto: DispatchTransferDto,
    @CurrentUser('id') userId: bigint
  ) {
    const items = dto.items.map(i => ({
      id: BigInt(i.id),
      dispatchedQuantity: i.dispatchedQuantity,
    }));
    return this.transfersService.dispatchTransfer(id, items, userId);
  }

  @Post(':id/complete')
  async completeTransfer(
    @Param('id', BigIntValidationPipe) id: bigint,
    @Body() dto: CompleteTransferDto,
    @CurrentUser('id') userId: bigint
  ) {
    const items = dto.items.map(i => ({
      id: BigInt(i.id),
      receivedQuantity: i.receivedQuantity,
    }));
    return this.transfersService.completeTransfer(id, items, userId);
  }

  @Get()
  async findAll(
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Query('take', new DefaultValuePipe(50), ParseIntPipe) take: number,
    @Query('status') status?: string,
    @CurrentUser('locationId') userLocationId?: bigint | null,
  ) {
    return this.transfersService.findAll(skip, take, status, userLocationId);
  }
}
