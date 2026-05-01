import { Injectable } from '@nestjs/common';
import { PrismaInventoryService } from '../../database/prisma-inventory.service.js';
import { Prisma } from '@prisma/inventory-client';

@Injectable()
export class StockAdjustmentsRepository {
  constructor(private readonly prisma: PrismaInventoryService) {}

  async createAdjustment(data: Omit<Prisma.StockAdjustmentUncheckedCreateInput, 'adjustmentNumber'>, items: Prisma.StockAdjustmentItemUncheckedCreateWithoutAdjustmentInput[]) {
    return this.prisma.$transaction(async (tx) => {
      const adjustmentNumber = `ADJ-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
      return tx.stockAdjustment.create({
        data: {
          ...data,
          adjustmentNumber,
          items: {
            create: items,
          },
        },
        include: { items: true },
      });
    });
  }

  async findById(id: bigint) {
    return this.prisma.stockAdjustment.findUnique({
      where: { id },
      include: {
        items: { include: { skuVariant: true } },
        location: true,
      },
    });
  }

  async updateStatus(id: bigint, status: string, updateData: Partial<Prisma.StockAdjustmentUncheckedUpdateInput> = {}) {
    return this.prisma.stockAdjustment.update({
      where: { id },
      data: {
        status,
        ...updateData,
      },
      include: { items: true },
    });
  }

  async findAll(skip?: number, take?: number, where?: Prisma.StockAdjustmentWhereInput) {
    const [data, total] = await Promise.all([
      this.prisma.stockAdjustment.findMany({ skip, take, where, orderBy: { createdAt: 'desc' } }),
      this.prisma.stockAdjustment.count({ where }),
    ]);
    return { data, total };
  }
}
