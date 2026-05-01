import { Injectable } from '@nestjs/common';
import { PrismaInventoryService } from '../../database/prisma-inventory.service.js';
import type { Prisma } from '@prisma/inventory-client';

@Injectable()
export class CategoriesRepository {
  constructor(private readonly prisma: PrismaInventoryService) {}

  async create(data: Prisma.CategoryUncheckedCreateInput) {
    return this.prisma.category.create({ data });
  }

  async findAll() {
    return this.prisma.category.findMany({
      include: { taxRule: true },
    });
  }

  async findById(id: bigint) {
    return this.prisma.category.findUnique({
      where: { id },
      include: {
        taxRule: true,
        children: true,
      },
    });
  }

  async update(id: bigint, data: Prisma.CategoryUncheckedUpdateInput) {
    return this.prisma.category.update({ where: { id }, data });
  }

  async softDelete(id: bigint) {
    return this.prisma.category.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
