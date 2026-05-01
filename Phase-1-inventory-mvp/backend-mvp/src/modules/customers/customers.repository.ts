import { Injectable } from '@nestjs/common';
import { PrismaInventoryService } from '../../database/prisma-inventory.service.js';
import type { Prisma } from '@prisma/inventory-client';

@Injectable()
export class CustomersRepository {
  constructor(private readonly prisma: PrismaInventoryService) {}

  async create(data: Prisma.CustomerUncheckedCreateInput) {
    return this.prisma.customer.create({ data });
  }

  async findAll() {
    return this.prisma.customer.findMany();
  }

  async findById(id: bigint) {
    return this.prisma.customer.findUnique({ where: { id } });
  }

  async update(id: bigint, data: Prisma.CustomerUncheckedUpdateInput) {
    return this.prisma.customer.update({ where: { id }, data });
  }

  async softDelete(id: bigint) {
    return this.prisma.customer.update({
      where: { id },
      data: {
        isActive: false,
        deletedAt: new Date(),
      },
    });
  }
}
