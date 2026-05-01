import { Injectable } from '@nestjs/common';
import { PrismaInventoryService } from '../../database/prisma-inventory.service.js';
import type { Prisma } from '@prisma/inventory-client';

@Injectable()
export class LocationsRepository {
  constructor(private readonly prisma: PrismaInventoryService) {}

  async create(data: Prisma.LocationUncheckedCreateInput) {
    return this.prisma.location.create({ data });
  }

  async findAll(where: Prisma.LocationWhereInput = {}) {
    return this.prisma.location.findMany({ where });
  }

  async findById(id: bigint) {
    return this.prisma.location.findUnique({ where: { id } });
  }

  async update(id: bigint, data: Prisma.LocationUncheckedUpdateInput) {
    return this.prisma.location.update({ where: { id }, data });
  }

  async softDelete(id: bigint) {
    return this.prisma.location.update({
      where: { id },
      data: {
        isActive: false,
        deletedAt: new Date(),
      },
    });
  }
}
