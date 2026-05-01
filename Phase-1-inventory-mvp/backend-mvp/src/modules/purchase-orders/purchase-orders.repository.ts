import { Injectable } from '@nestjs/common';
import { PrismaInventoryService } from '../../database/prisma-inventory.service.js';
import { Prisma } from '@prisma/inventory-client';

@Injectable()
export class PurchaseOrdersRepository {
  constructor(private readonly prisma: PrismaInventoryService) {}

  async createPo(data: Omit<Prisma.PurchaseOrderUncheckedCreateInput, 'poNumber'>, items: Prisma.PurchaseOrderItemUncheckedCreateWithoutPurchaseOrderInput[]) {
    return this.prisma.$transaction(async (tx) => {
      const poNumber = `PO-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
      return tx.purchaseOrder.create({
        data: {
          ...data,
          poNumber,
          items: {
            create: items,
          },
        },
        include: { items: true },
      });
    });
  }

  async findPoById(id: bigint) {
    return this.prisma.purchaseOrder.findUnique({
      where: { id },
      include: {
        items: {
          include: { skuVariant: true },
        },
        supplier: true,
        destinationLocation: true,
      },
    });
  }

  async updatePoStatus(id: bigint, status: string, approvedBy?: bigint) {
    return this.prisma.purchaseOrder.update({
      where: { id },
      data: {
        status,
        ...(approvedBy ? { approvedBy, approvedAt: new Date() } : {}),
      },
    });
  }

  async createGrn(data: Omit<Prisma.GoodsReceivedNoteUncheckedCreateInput, 'grnNumber'>, items: Prisma.GrnItemUncheckedCreateWithoutGrnInput[]) {
    return this.prisma.$transaction(async (tx) => {
      const grnNumber = `GRN-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
      return tx.goodsReceivedNote.create({
        data: {
          ...data,
          grnNumber,
          items: {
            create: items,
          },
        },
        include: { items: true },
      });
    });
  }

  async findGrnById(id: bigint) {
    return this.prisma.goodsReceivedNote.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            skuVariant: true,
            purchaseOrderItem: true,
          },
        },
        purchaseOrder: true,
      },
    });
  }

  async updateGrnStatus(id: bigint, status: string) {
    return this.prisma.goodsReceivedNote.update({
      where: { id },
      data: { status },
      include: { items: { include: { skuVariant: true } } },
    });
  }

  async findAllPos(skip?: number, take?: number, where?: Prisma.PurchaseOrderWhereInput) {
    const [data, total] = await Promise.all([
      this.prisma.purchaseOrder.findMany({ skip, take, where, orderBy: { createdAt: 'desc' } }),
      this.prisma.purchaseOrder.count({ where }),
    ]);
    return { data, total };
  }
}
