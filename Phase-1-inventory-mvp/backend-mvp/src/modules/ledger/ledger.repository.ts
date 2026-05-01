import { Injectable } from '@nestjs/common';
import { PrismaInventoryReplicaService } from '../../database/prisma-inventory-replica.service.js';
import { Prisma } from '@prisma/inventory-client';

@Injectable()
export class LedgerRepository {
  constructor(private readonly prismaReplica: PrismaInventoryReplicaService) {}

  async findAll(
    skip?: number,
    take?: number,
    where?: Prisma.LedgerEntryWhereInput,
    orderBy?: Prisma.LedgerEntryOrderByWithRelationInput
  ) {
    const [data, total] = await Promise.all([
      this.prismaReplica.ledgerEntry.findMany({
        skip,
        take,
        where,
        orderBy: orderBy ?? { createdAt: 'desc' },
        include: {
          skuVariant: { include: { product: true } },
          location: true,
        },
      }),
      this.prismaReplica.ledgerEntry.count({ where }),
    ]);

    return { data, total };
  }

  async findById(id: bigint) {
    return this.prismaReplica.ledgerEntry.findUnique({
      where: { id },
      include: {
        skuVariant: { include: { product: true } },
        location: true,
      },
    });
  }
}
