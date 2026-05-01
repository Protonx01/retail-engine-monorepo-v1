import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PurchaseOrdersRepository } from './purchase-orders.repository.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { AuditService } from '../../audit/audit.service.js';
import { Prisma } from '@prisma/inventory-client';
import { Decimal } from '@prisma/inventory-client/runtime/library';

@Injectable()
export class PurchaseOrdersService {
  constructor(
    private readonly poRepository: PurchaseOrdersRepository,
    private readonly inventoryService: InventoryService,
    private readonly auditService: AuditService,
  ) {}

  async createPo(
    supplierId: bigint,
    destinationLocationId: bigint,
    expectedDeliveryDate: Date | undefined,
    notes: string | undefined,
    items: { skuVariantId: bigint; orderedQuantity: string; unitCost: string }[],
    userId: bigint
  ) {
    if (!items.length) {
      throw new BadRequestException('Purchase order must contain at least one item');
    }

    let totalAmount = new Decimal(0);
    const createItems = items.map(item => {
      const q = new Decimal(item.orderedQuantity);
      const c = new Decimal(item.unitCost);
      const lineTotal = q.mul(c);
      totalAmount = totalAmount.add(lineTotal);
      return {
        skuVariantId: item.skuVariantId,
        orderedQuantity: q,
        unitCost: c,
        lineTotal,
      };
    });

    return this.poRepository.createPo({
      supplierId,
      destinationLocationId,
      expectedDeliveryDate,
      notes,
      totalAmount,
      status: 'DRAFT',
      createdBy: userId,
    }, createItems);
  }

  async confirmPo(id: bigint, userId: bigint) {
    const po = await this.poRepository.findPoById(id);
    if (!po) throw new NotFoundException(`PO ${id} not found`);
    if (po.status !== 'DRAFT') throw new BadRequestException(`Cannot confirm PO with status ${po.status}`);

    const updated = await this.poRepository.updatePoStatus(id, 'APPROVED', userId);

    await this.auditService.log({
      module: 'PURCHASE_ORDERS',
      entityType: 'PURCHASE_ORDER',
      action: 'APPROVE',
      userId,
      entityId: po.id,
      newValue: { status: 'APPROVED' }
    });

    return updated;
  }

  async createGrn(
    purchaseOrderId: bigint,
    supplierInvoiceNumber: string | undefined,
    notes: string | undefined,
    items: { purchaseOrderItemId: bigint; skuVariantId: bigint; receivedQuantity: string; unitCost: string }[],
    userId: bigint
  ) {
    const po = await this.poRepository.findPoById(purchaseOrderId);
    if (!po) throw new NotFoundException(`PO ${purchaseOrderId} not found`);
    if (po.status !== 'APPROVED') throw new BadRequestException(`Cannot create GRN for PO in status ${po.status}`);

    const createItems = items.map(item => ({
      purchaseOrderItemId: item.purchaseOrderItemId,
      skuVariantId: item.skuVariantId,
      receivedQuantity: new Decimal(item.receivedQuantity),
      unitCost: new Decimal(item.unitCost),
    }));

    return this.poRepository.createGrn({
      purchaseOrderId,
      locationId: po.destinationLocationId,
      supplierInvoiceNumber,
      notes,
      status: 'DRAFT',
      receivedBy: userId,
    }, createItems);
  }

  async confirmGrn(id: bigint, userId: bigint) {
    const grn = await this.poRepository.findGrnById(id);
    if (!grn) throw new NotFoundException(`GRN ${id} not found`);
    if (grn.status !== 'DRAFT') throw new BadRequestException(`Cannot confirm GRN in status ${grn.status}`);

    // Update GRN status
    const updatedGrn = await this.poRepository.updateGrnStatus(id, 'COMPLETED');

    // Add stock based on unitsPerPack conversion
    const stockParams = updatedGrn.items.map(item => {
      const unitsPerPack = new Decimal(item.skuVariant.unitsPerPack || 1);
      const totalUnits = item.receivedQuantity.mul(unitsPerPack);

      return {
        skuVariantId: item.skuVariantId,
        locationId: updatedGrn.locationId,
        quantity: totalUnits,
        referenceType: 'GRN',
        referenceId: updatedGrn.id,
        note: `GRN Completion ${updatedGrn.grnNumber}`,
        userId,
      };
    });

    await this.inventoryService.addStockBatch(stockParams);

    await this.auditService.log({
      module: 'PURCHASE_ORDERS',
      entityType: 'GRN',
      action: 'CONFIRM',
      userId,
      entityId: updatedGrn.id,
      newValue: { status: 'COMPLETED' }
    });

    return updatedGrn;
  }

  async findAllPos(skip?: number, take?: number, status?: string, userLocationId?: bigint | null) {
    const where: any = {};
    if (status) where.status = status;
    if (userLocationId) where.destinationLocationId = userLocationId;

    return this.poRepository.findAllPos(skip, take, where);
  }
}
