import { Injectable } from '@nestjs/common';
import { PrismaInventoryService } from '../../database/prisma-inventory.service.js';
import type { Prisma } from '@prisma/inventory-client';

@Injectable()
export class ProductsRepository {
  constructor(private readonly prisma: PrismaInventoryService) {}

  async create(data: Prisma.ProductUncheckedCreateInput) {
    return this.prisma.product.create({ data });
  }

  async findAll() {
    return this.prisma.product.findMany({
      include: {
        category: true,
        taxRule: true,
      },
    });
  }

  async findById(id: bigint) {
    return this.prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        taxRule: true,
        skuVariants: true,
      },
    });
  }

  async findByIdBasic(id: bigint) {
    return this.prisma.product.findUnique({ where: { id } });
  }

  async update(id: bigint, data: Prisma.ProductUncheckedUpdateInput) {
    return this.prisma.product.update({ where: { id }, data });
  }

  async softDelete(id: bigint) {
    return this.prisma.product.update({
      where: { id },
      data: {
        isActive: false,
        deletedAt: new Date(),
      },
    });
  }
}
