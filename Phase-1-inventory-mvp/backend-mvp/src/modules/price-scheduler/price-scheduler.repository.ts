import { Injectable } from '@nestjs/common';
import { PrismaInventoryService } from '../../database/prisma-inventory.service.js';
import type { Prisma } from '@prisma/inventory-client';

@Injectable()
export class PriceSchedulerRepository {
  constructor(private readonly prisma: PrismaInventoryService) {}

  async create(data: Prisma.PriceIncrementRuleUncheckedCreateInput) {
    return this.prisma.priceIncrementRule.create({ data });
  }

  async findAll() {
    return this.prisma.priceIncrementRule.findMany({
      include: {
        skuVariant: true,
        category: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: bigint) {
    return this.prisma.priceIncrementRule.findUnique({
      where: { id },
      include: {
        skuVariant: true,
        category: true,
      },
    });
  }

  async findActiveRules() {
    return this.prisma.priceIncrementRule.findMany({
      where: { isActive: true },
      include: {
        skuVariant: true,
        category: true,
      },
    });
  }

  async update(id: bigint, data: Prisma.PriceIncrementRuleUncheckedUpdateInput) {
    return this.prisma.priceIncrementRule.update({ where: { id }, data });
  }

  async deactivate(id: bigint) {
    return this.prisma.priceIncrementRule.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async updateLastRun(id: bigint, nextRunAt: Date | null) {
    return this.prisma.priceIncrementRule.update({
      where: { id },
      data: {
        lastRunAt: new Date(),
        nextRunAt,
      },
    });
  }

  /** Find all product prices matching a rule's scope (SKU or category-wide) */
  async findPricesForRule(skuVariantId: bigint | null, categoryId: bigint | null, channel: string) {
    const where: Prisma.ProductPriceWhereInput = { channel };

    if (skuVariantId) {
      where.skuVariantId = skuVariantId;
    } else if (categoryId) {
      where.skuVariant = { product: { categoryId } };
    }

    return this.prisma.productPrice.findMany({ where });
  }
}
