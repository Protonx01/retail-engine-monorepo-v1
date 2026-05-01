import { Injectable } from '@nestjs/common';
import { PrismaInventoryService } from '../../../database/prisma-inventory.service.js';
import type { Prisma } from '@prisma/inventory-client';

@Injectable()
export class SkuVariantsRepository {
  constructor(private readonly prisma: PrismaInventoryService) {}

  async create(data: Prisma.SkuVariantUncheckedCreateInput) {
    return this.prisma.skuVariant.create({ data });
  }

  async findAll() {
    return this.prisma.skuVariant.findMany({
      include: { product: true },
    });
  }

  async findById(id: bigint) {
    return this.prisma.skuVariant.findUnique({
      where: { id },
      include: { product: true },
    });
  }

  async findByIdBasic(id: bigint) {
    return this.prisma.skuVariant.findUnique({ where: { id } });
  }

  async update(id: bigint, data: Prisma.SkuVariantUncheckedUpdateInput) {
    return this.prisma.skuVariant.update({ where: { id }, data });
  }

  async softDelete(id: bigint) {
    return this.prisma.skuVariant.update({
      where: { id },
      data: {
        isActive: false,
        deletedAt: new Date(),
      },
    });
  }
}
