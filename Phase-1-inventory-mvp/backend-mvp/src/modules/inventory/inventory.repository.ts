import { Injectable } from '@nestjs/common';
import { PrismaInventoryService } from '../../database/prisma-inventory.service.js';
import { Prisma } from '@prisma/inventory-client';
import { InsufficientStockException } from '../../common/exceptions/domain.exceptions.js';
import { Decimal } from '@prisma/inventory-client/runtime/library';

export interface StockMutationParams {
  skuVariantId: bigint;
  locationId: bigint;
  quantity: Decimal;
  referenceType: string;
  referenceId: bigint;
  note?: string;
  userId: bigint;
}

@Injectable()
export class InventoryRepository {
  constructor(private readonly prisma: PrismaInventoryService) {}

  private async getOrCreateStock(tx: Prisma.TransactionClient, skuVariantId: bigint, locationId: bigint) {
    let stock = await tx.stock.findUnique({
      where: { skuVariantId_locationId: { skuVariantId, locationId } },
    });

    if (!stock) {
      stock = await tx.stock.create({
        data: {
          skuVariantId,
          locationId,
          quantityOnHand: new Decimal(0),
          quantityReserved: new Decimal(0),
          quantityAvailable: new Decimal(0),
        },
      });
    }
    return stock;
  }

  private async mutateStockAtomic(
    tx: Prisma.TransactionClient,
    params: StockMutationParams,
    entryType: string,
    operation: 'ADD' | 'SUBTRACT'
  ) {
    const stock = await this.getOrCreateStock(tx, params.skuVariantId, params.locationId);
    
    let newAvailable = stock.quantityAvailable;
    let newOnHand = stock.quantityOnHand;

    if (operation === 'ADD') {
      newAvailable = stock.quantityAvailable.plus(params.quantity);
      newOnHand = stock.quantityOnHand.plus(params.quantity);
    } else {
      newAvailable = stock.quantityAvailable.minus(params.quantity);
      newOnHand = stock.quantityOnHand.minus(params.quantity);
      
      if (newAvailable.lessThan(0) || newOnHand.lessThan(0)) {
        throw new InsufficientStockException(params.skuVariantId.toString(), params.locationId.toString());
      }
    }

    const updatedStock = await tx.stock.update({
      where: { id: stock.id },
      data: {
        quantityAvailable: newAvailable,
        quantityOnHand: newOnHand,
      },
    });

    await tx.ledgerEntry.create({
      data: {
        skuVariantId: params.skuVariantId,
        locationId: params.locationId,
        entryType,
        quantity: operation === 'ADD' ? params.quantity : params.quantity.negated(),
        quantityBefore: stock.quantityOnHand, // Recording on-hand change
        quantityAfter: newOnHand,
        referenceType: params.referenceType,
        referenceId: params.referenceId,
        note: params.note,
        createdBy: params.userId,
      },
    });

    if (operation === 'SUBTRACT') {
      const thresholds = await tx.lowStockThreshold.findMany({
        where: {
          skuVariantId: params.skuVariantId,
          locationId: params.locationId,
        },
      });

      if (thresholds.length > 0) {
        const threshold = thresholds[0];
        if (newAvailable.lessThanOrEqualTo(threshold.thresholdQuantity)) {
          const existingAlerts = await tx.lowStockAlert.findMany({
            where: {
              skuVariantId: params.skuVariantId,
              locationId: params.locationId,
              status: 'OPEN',
            },
          });

          if (existingAlerts.length === 0) {
            await tx.lowStockAlert.create({
              data: {
                skuVariantId: params.skuVariantId,
                locationId: params.locationId,
                quantityAtTrigger: newAvailable,
                thresholdQuantity: threshold.thresholdQuantity,
                status: 'OPEN',
              },
            });
          }
        }
      }
    }

    return updatedStock;
  }

  async addStock(params: StockMutationParams) {
    return this.prisma.$transaction(async (tx) => {
      return this.mutateStockAtomic(tx, params, 'ADDITION', 'ADD');
    });
  }

  async addStockBatch(paramsList: StockMutationParams[]) {
    return this.prisma.$transaction(async (tx) => {
      const results = [];
      for (const params of paramsList) {
        results.push(await this.mutateStockAtomic(tx, params, 'ADDITION', 'ADD'));
      }
      return results;
    });
  }

  async deductStock(params: StockMutationParams) {
    return this.prisma.$transaction(async (tx) => {
      return this.mutateStockAtomic(tx, params, 'DEDUCTION', 'SUBTRACT');
    });
  }

  async transferOut(params: StockMutationParams) {
    return this.prisma.$transaction(async (tx) => {
      return this.mutateStockAtomic(tx, params, 'TRANSFER_OUT', 'SUBTRACT');
    });
  }

  async transferOutBatch(paramsList: StockMutationParams[]) {
    return this.prisma.$transaction(async (tx) => {
      const results = [];
      for (const params of paramsList) {
        results.push(await this.mutateStockAtomic(tx, params, 'TRANSFER_OUT', 'SUBTRACT'));
      }
      return results;
    });
  }

  async transferIn(params: StockMutationParams) {
    return this.prisma.$transaction(async (tx) => {
      return this.mutateStockAtomic(tx, params, 'TRANSFER_IN', 'ADD');
    });
  }

  async transferInBatch(paramsList: StockMutationParams[]) {
    return this.prisma.$transaction(async (tx) => {
      const results = [];
      for (const params of paramsList) {
        results.push(await this.mutateStockAtomic(tx, params, 'TRANSFER_IN', 'ADD'));
      }
      return results;
    });
  }

  async applyAdjustment(params: StockMutationParams, isPositive: boolean) {
    return this.prisma.$transaction(async (tx) => {
      const entryType = isPositive ? 'ADJUSTMENT_ADD' : 'ADJUSTMENT_DEDUCT';
      const operation = isPositive ? 'ADD' : 'SUBTRACT';
      return this.mutateStockAtomic(tx, params, entryType, operation);
    });
  }

  async applyAdjustmentBatch(paramsList: { params: StockMutationParams; isPositive: boolean }[]) {
    return this.prisma.$transaction(async (tx) => {
      const results = [];
      for (const item of paramsList) {
        const entryType = item.isPositive ? 'ADJUSTMENT_ADD' : 'ADJUSTMENT_DEDUCT';
        const operation = item.isPositive ? 'ADD' : 'SUBTRACT';
        results.push(await this.mutateStockAtomic(tx, item.params, entryType, operation));
      }
      return results;
    });
  }

  async findStock(where: Prisma.StockWhereInput, skip?: number, take?: number) {
    const [data, total] = await Promise.all([
      this.prisma.stock.findMany({
        where,
        skip,
        take,
        include: {
          skuVariant: { include: { product: true } },
          location: true,
        },
      }),
      this.prisma.stock.count({ where }),
    ]);
    return { data, total };
  }

  // Thresholds and Alerts
  async findThresholds(where: Prisma.LowStockThresholdWhereInput) {
    return this.prisma.lowStockThreshold.findMany({ where });
  }

  async setThreshold(data: Prisma.LowStockThresholdUncheckedCreateInput) {
    return this.prisma.lowStockThreshold.upsert({
      where: {
        skuVariantId_locationId: {
          skuVariantId: data.skuVariantId,
          locationId: data.locationId,
        },
      },
      create: data,
      update: {
        thresholdQuantity: data.thresholdQuantity,
      },
    });
  }

  async createAlert(data: Prisma.LowStockAlertUncheckedCreateInput) {
    return this.prisma.lowStockAlert.create({ data });
  }

  async findAlerts(where: Prisma.LowStockAlertWhereInput) {
    return this.prisma.lowStockAlert.findMany({
      where,
      include: {
        skuVariant: { include: { product: true } },
        location: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
