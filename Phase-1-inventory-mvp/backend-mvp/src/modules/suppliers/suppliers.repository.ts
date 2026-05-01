import { Injectable } from '@nestjs/common';
import { PrismaInventoryService } from '../../database/prisma-inventory.service.js';
import type { Prisma } from '@prisma/inventory-client';

@Injectable()
export class SuppliersRepository {
  constructor(private readonly prisma: PrismaInventoryService) {}

  async create(data: Prisma.SupplierUncheckedCreateInput) {
    return this.prisma.supplier.create({ data });
  }

  async findAll() {
    return this.prisma.supplier.findMany();
  }

  async findById(id: bigint) {
    return this.prisma.supplier.findUnique({ where: { id } });
  }

  async update(id: bigint, data: Prisma.SupplierUncheckedUpdateInput) {
    return this.prisma.supplier.update({ where: { id }, data });
  }

  async softDelete(id: bigint) {
    return this.prisma.supplier.update({
      where: { id },
      data: {
        isActive: false,
        deletedAt: new Date(),
      },
    });
  }
}
