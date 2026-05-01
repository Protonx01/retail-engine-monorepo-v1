import { Injectable } from '@nestjs/common';
import { PrismaInventoryService } from '../../database/prisma-inventory.service.js';
import type { Prisma } from '@prisma/inventory-client';

@Injectable()
export class PricingRepository {
  constructor(private readonly prisma: PrismaInventoryService) {}

  async setPriceAtomically(
    priceData: Prisma.ProductPriceUncheckedCreateInput,
    historyData: Prisma.PriceHistoryUncheckedCreateInput,
    auditData: Omit<Prisma.AuditLogUncheckedCreateInput, 'id' | 'createdAt' | 'entityId' | 'newValue'>
  ) {
    return this.prisma.$transaction(async (tx) => {
      const productPrice = await tx.productPrice.upsert({
        where: {
          skuVariantId_locationId_channel_minQuantity: {
            skuVariantId: priceData.skuVariantId,
            locationId: priceData.locationId ?? 0,
            channel: priceData.channel,
            minQuantity: priceData.minQuantity ?? 1,
          },
        },
        create: priceData,
        update: {
          price: priceData.price,
          marginPct: priceData.marginPct,
          updatedBy: priceData.updatedBy,
        },
      });

      await tx.priceHistory.create({
        data: {
          ...historyData,
          skuVariantId: productPrice.skuVariantId, // Ensures we use the same skuVariantId
        },
      });

      await tx.auditLog.create({
        data: {
          ...auditData,
          entityId: productPrice.id,
          newValue: JSON.parse(
            JSON.stringify(productPrice, (_, v) => (typeof v === 'bigint' ? v.toString() : v))
          ),
        },
      });

      return productPrice;
    });
  }

  async findAll(where: Prisma.ProductPriceWhereInput = {}) {
    return this.prisma.productPrice.findMany({
      where,
      include: {
        skuVariant: { include: { product: true } },
        location: true,
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async findById(id: bigint) {
    return this.prisma.productPrice.findUnique({
      where: { id },
      include: {
        skuVariant: { include: { product: true } },
        location: true,
      },
    });
  }

  async updatePriceAtomically(
    id: bigint,
    updateData: Prisma.ProductPriceUncheckedUpdateInput,
    historyData: Prisma.PriceHistoryUncheckedCreateInput | null,
    auditData: Omit<Prisma.AuditLogUncheckedCreateInput, 'id' | 'createdAt' | 'entityId' | 'newValue'>
  ) {
    return this.prisma.$transaction(async (tx) => {
      const productPrice = await tx.productPrice.update({ where: { id }, data: updateData });

      if (historyData) {
        await tx.priceHistory.create({ data: historyData });
      }

      await tx.auditLog.create({
        data: {
          ...auditData,
          entityId: productPrice.id,
          newValue: JSON.parse(
            JSON.stringify(productPrice, (_, v) => (typeof v === 'bigint' ? v.toString() : v))
          ),
        },
      });

      return productPrice;
    });
  }

  async delete(id: bigint) {
    return this.prisma.productPrice.delete({ where: { id } });
  }

  /** Resolve the best price for a SKU at a location/channel. Location-specific > default (null location). */
  async resolvePrice(skuVariantId: bigint, locationId: bigint | null, channel: string, quantity: number) {
    // Try location-specific price first
    if (locationId) {
      const locationPrice = await this.prisma.productPrice.findFirst({
        where: {
          skuVariantId,
          locationId,
          channel,
          minQuantity: { lte: quantity },
        },
        orderBy: { minQuantity: 'desc' },
      });
      if (locationPrice) return locationPrice;
    }

    // Fall back to default (null location) price
    return this.prisma.productPrice.findFirst({
      where: {
        skuVariantId,
        locationId: null,
        channel,
        minQuantity: { lte: quantity },
      },
      orderBy: { minQuantity: 'desc' },
    });
  }

  async createPriceHistory(data: Prisma.PriceHistoryUncheckedCreateInput) {
    return this.prisma.priceHistory.create({ data });
  }

  async findPriceHistory(skuVariantId: bigint) {
    return this.prisma.priceHistory.findMany({
      where: { skuVariantId },
      orderBy: { createdAt: 'desc' },
    });
  }
}
