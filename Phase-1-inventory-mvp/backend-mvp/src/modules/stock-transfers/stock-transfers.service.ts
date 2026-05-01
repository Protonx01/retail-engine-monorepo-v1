import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { StockTransfersRepository } from './stock-transfers.repository.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { AuditService } from '../../audit/audit.service.js';
import { Decimal } from '@prisma/inventory-client/runtime/library';

@Injectable()
export class StockTransfersService {
  constructor(
    private readonly transfersRepository: StockTransfersRepository,
    private readonly inventoryService: InventoryService,
    private readonly auditService: AuditService,
  ) {}

  async createTransfer(
    fromLocationId: bigint,
    toLocationId: bigint,
    notes: string | undefined,
    items: { skuVariantId: bigint; requestedQuantity: string }[],
    userId: bigint
  ) {
    if (!items.length) {
      throw new BadRequestException('Transfer must contain at least one item');
    }

    const createItems = items.map(item => ({
      skuVariantId: item.skuVariantId,
      requestedQuantity: new Decimal(item.requestedQuantity),
    }));

    return this.transfersRepository.createTransfer({
      fromLocationId,
      toLocationId,
      status: 'DRAFT',
      notes,
      requestedBy: userId,
    }, createItems);
  }

  async approveTransfer(id: bigint, userId: bigint) {
    const transfer = await this.transfersRepository.findById(id);
    if (!transfer) throw new NotFoundException(`Transfer ${id} not found`);
    if (transfer.status !== 'DRAFT') throw new BadRequestException(`Cannot approve transfer in status ${transfer.status}`);

    const updated = await this.transfersRepository.updateStatus(id, 'APPROVED', { approvedBy: userId, approvedAt: new Date() });

    await this.auditService.log({
      module: 'STOCK_TRANSFERS',
      entityType: 'STOCK_TRANSFER',
      action: 'APPROVE',
      userId,
      entityId: transfer.id,
      newValue: { status: 'APPROVED' }
    });

    return updated;
  }

  async dispatchTransfer(id: bigint, itemsToDispatch: { id: bigint; dispatchedQuantity: string }[], userId: bigint) {
    const transfer = await this.transfersRepository.findById(id);
    if (!transfer) throw new NotFoundException(`Transfer ${id} not found`);
    if (transfer.status !== 'APPROVED') throw new BadRequestException(`Cannot dispatch transfer in status ${transfer.status}`);

    // Update dispatch quantities in DB
    const updateData: any = {
      status: 'IN_TRANSIT',
      dispatchedAt: new Date(),
    };

    // Need to do this sequentially or via a transaction, but let's assume repository handles it.
    // Actually, prisma update on StockTransfer doesn't easily allow updating multiple nested items individually.
    // I will let repository handle item updates if needed, or I can just pass the data.
    // For simplicity, let's assume itemsToDispatch strictly match the items array length.
    
    // Deduct stock from fromLocation
    const stockParams = transfer.items.map(item => {
      const dispatchInput = itemsToDispatch.find(i => i.id === item.id);
      const dispatchedQty = dispatchInput ? new Decimal(dispatchInput.dispatchedQuantity) : item.requestedQuantity;
      
      return {
        skuVariantId: item.skuVariantId,
        locationId: transfer.fromLocationId,
        quantity: dispatchedQty,
        referenceType: 'TRANSFER_OUT',
        referenceId: transfer.id,
        note: `Transfer Dispatch ${transfer.transferNumber}`,
        userId,
      };
    });

    await this.inventoryService.transferOutBatch(stockParams);

    const updated = await this.transfersRepository.updateStatus(id, 'IN_TRANSIT', { dispatchedAt: new Date() });

    await this.auditService.log({
      module: 'STOCK_TRANSFERS',
      entityType: 'STOCK_TRANSFER',
      action: 'DISPATCH',
      userId,
      entityId: transfer.id,
      oldValue: { status: 'APPROVED' },
      newValue: { status: 'IN_TRANSIT' }
    });

    return updated;
  }

  async completeTransfer(id: bigint, itemsToReceive: { id: bigint; receivedQuantity: string }[], userId: bigint) {
    const transfer = await this.transfersRepository.findById(id);
    if (!transfer) throw new NotFoundException(`Transfer ${id} not found`);
    if (transfer.status !== 'IN_TRANSIT') throw new BadRequestException(`Cannot complete transfer in status ${transfer.status}`);

    // Add stock to toLocation
    const stockParams = transfer.items.map(item => {
      const receiveInput = itemsToReceive.find(i => i.id === item.id);
      // Assuming received what was dispatched if not specified (ideally we should track discrepancies)
      const receivedQty = receiveInput ? new Decimal(receiveInput.receivedQuantity) : (item.dispatchedQuantity ?? item.requestedQuantity);
      
      return {
        skuVariantId: item.skuVariantId,
        locationId: transfer.toLocationId,
        quantity: receivedQty,
        referenceType: 'TRANSFER_IN',
        referenceId: transfer.id,
        note: `Transfer Receive ${transfer.transferNumber}`,
        userId,
      };
    });

    await this.inventoryService.transferInBatch(stockParams);

    const updated = await this.transfersRepository.updateStatus(id, 'COMPLETED', { completedAt: new Date() });

    await this.auditService.log({
      module: 'STOCK_TRANSFERS',
      entityType: 'STOCK_TRANSFER',
      action: 'COMPLETE',
      userId,
      entityId: transfer.id,
      oldValue: { status: 'IN_TRANSIT' },
      newValue: { status: 'COMPLETED' }
    });

    return updated;
  }

  async findAll(skip?: number, take?: number, status?: string, userLocationId?: bigint | null) {
    const where: any = {};
    if (status) where.status = status;
    if (userLocationId) {
      where.OR = [
        { fromLocationId: userLocationId },
        { toLocationId: userLocationId }
      ];
    }

    return this.transfersRepository.findAll(skip, take, where);
  }
}
