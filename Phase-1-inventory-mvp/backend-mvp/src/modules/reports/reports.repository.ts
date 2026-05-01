import { Injectable } from '@nestjs/common';
import { PrismaInventoryReplicaService } from '../../database/prisma-inventory-replica.service.js';
import { Prisma } from '@prisma/inventory-client';

@Injectable()
export class ReportsRepository {
  constructor(private readonly prismaReplica: PrismaInventoryReplicaService) {}

  async getStock(where: Prisma.StockWhereInput, skip?: number, take?: number) {
    const [data, total] = await Promise.all([
      this.prismaReplica.stock.findMany({
        where,
        skip,
        take,
        include: {
          skuVariant: {
            include: { product: true },
          },
          location: true,
        },
      }),
      this.prismaReplica.stock.count({ where }),
    ]);

    return { data, total };
  }

  async getLedgerEntries(where: Prisma.LedgerEntryWhereInput, skip?: number, take?: number) {
    const [data, total] = await Promise.all([
      this.prismaReplica.ledgerEntry.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          skuVariant: {
            include: { product: true },
          },
        },
      }),
      this.prismaReplica.ledgerEntry.count({ where }),
    ]);

    return { data, total };
  }

  async getAllActiveLocations() {
    return this.prismaReplica.location.findMany({
      where: { isActive: true },
    });
  }
}
