import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { StockAdjustmentsRepository } from './stock-adjustments.repository.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { AuditService } from '../../audit/audit.service.js';
import { ConfigService } from '@nestjs/config';
import { Decimal } from '@prisma/inventory-client/runtime/library';
import { Role } from '../../common/types/roles.enum.js';

@Injectable()
export class StockAdjustmentsService {
  constructor(
    private readonly adjustmentsRepository: StockAdjustmentsRepository,
    private readonly inventoryService: InventoryService,
    private readonly auditService: AuditService,
    private readonly configService: ConfigService,
  ) {}

  async createAdjustment(
    locationId: bigint,
    reason: string,
    notes: string | undefined,
    items: { skuVariantId: bigint; quantityBefore: string; quantityChange: string; quantityAfter: string }[],
    userId: bigint
  ) {
    if (!items.length) {
      throw new BadRequestException('Adjustment must contain at least one item');
    }

    const createItems = items.map(item => ({
      skuVariantId: item.skuVariantId,
      quantityBefore: new Decimal(item.quantityBefore),
      quantityChange: new Decimal(item.quantityChange),
      quantityAfter: new Decimal(item.quantityAfter),
    }));

    return this.adjustmentsRepository.createAdjustment({
      locationId,
      reason,
      status: 'DRAFT',
      notes,
      createdBy: userId,
    }, createItems);
  }

  async approveAdjustment(id: bigint, userId: bigint, userRole: string) {
    const adjustment = await this.adjustmentsRepository.findById(id);
    if (!adjustment) throw new NotFoundException(`Adjustment ${id} not found`);
    if (adjustment.status !== 'DRAFT') throw new BadRequestException(`Cannot approve adjustment in status ${adjustment.status}`);

    // Check threshold
    const threshold = this.configService.get<number>('app.adjustmentApprovalThreshold') || 10;
    
    // Check if any item exceeds the threshold
    const exceedsThreshold = adjustment.items.some(item => 
      item.quantityChange.abs().greaterThan(threshold)
    );

    if (exceedsThreshold && userRole !== Role.ADMIN && userRole !== Role.SUPER_ADMIN) {
      throw new BadRequestException(`Adjustment exceeds approval threshold. Requires ADMIN or SUPER_ADMIN.`);
    }

    const updated = await this.adjustmentsRepository.updateStatus(id, 'APPROVED', {
      approvedBy: userId,
      approvedAt: new Date(),
    });

    await this.auditService.log({
      module: 'STOCK_ADJUSTMENTS',
      entityType: 'STOCK_ADJUSTMENT',
      action: 'APPROVE',
      userId,
      entityId: adjustment.id,
      newValue: { status: 'APPROVED' }
    });

    return updated;
  }

  async applyAdjustment(id: bigint, userId: bigint) {
    const adjustment = await this.adjustmentsRepository.findById(id);
    if (!adjustment) throw new NotFoundException(`Adjustment ${id} not found`);
    if (adjustment.status !== 'APPROVED') throw new BadRequestException(`Cannot apply adjustment in status ${adjustment.status}`);

    // Update stock in DB
    const stockParamsList = adjustment.items.map(item => {
      const isPositive = item.quantityChange.greaterThan(0);
      const quantityToMutate = item.quantityChange.abs();

      return {
        params: {
          skuVariantId: item.skuVariantId,
          locationId: adjustment.locationId,
          quantity: quantityToMutate,
          referenceType: 'ADJUSTMENT',
          referenceId: adjustment.id,
          note: `Stock Adjustment ${adjustment.adjustmentNumber}: ${adjustment.reason}`,
          userId,
        },
        isPositive,
      };
    });

    await this.inventoryService.applyAdjustmentBatch(stockParamsList);

    const updated = await this.adjustmentsRepository.updateStatus(id, 'APPLIED', {
      appliedAt: new Date(),
    });

    await this.auditService.log({
      module: 'STOCK_ADJUSTMENTS',
      entityType: 'STOCK_ADJUSTMENT',
      action: 'APPLY',
      userId,
      entityId: adjustment.id,
      oldValue: { status: 'APPROVED' },
      newValue: { status: 'APPLIED' }
    });

    return updated;
  }

  async findAll(skip?: number, take?: number, status?: string, userLocationId?: bigint | null) {
    const where: any = {};
    if (status) where.status = status;
    if (userLocationId) where.locationId = userLocationId;

    return this.adjustmentsRepository.findAll(skip, take, where);
  }
}
