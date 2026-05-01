import { Injectable } from '@nestjs/common';
import { PrismaInventoryService } from '../../database/prisma-inventory.service.js';
import { Prisma } from '@prisma/inventory-client';

@Injectable()
export class StockTransfersRepository {
  constructor(private readonly prisma: PrismaInventoryService) {}

  async createTransfer(data: Omit<Prisma.StockTransferUncheckedCreateInput, 'transferNumber'>, items: Prisma.StockTransferItemUncheckedCreateWithoutTransferInput[]) {
    return this.prisma.$transaction(async (tx) => {
      const transferNumber = `TRF-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
      return tx.stockTransfer.create({
        data: {
          ...data,
          transferNumber,
          items: {
            create: items,
          },
        },
        include: { items: true },
      });
    });
  }

  async findById(id: bigint) {
    return this.prisma.stockTransfer.findUnique({
      where: { id },
      include: {
        items: { include: { skuVariant: true } },
        fromLocation: true,
        toLocation: true,
      },
    });
  }

  async updateStatus(id: bigint, status: string, updateData: Partial<Prisma.StockTransferUncheckedUpdateInput> = {}) {
    return this.prisma.stockTransfer.update({
      where: { id },
      data: {
        status,
        ...updateData,
      },
      include: { items: true },
    });
  }

  async findAll(skip?: number, take?: number, where?: Prisma.StockTransferWhereInput) {
    const [data, total] = await Promise.all([
      this.prisma.stockTransfer.findMany({ skip, take, where, orderBy: { createdAt: 'desc' } }),
      this.prisma.stockTransfer.count({ where }),
    ]);
    return { data, total };
  }
}
