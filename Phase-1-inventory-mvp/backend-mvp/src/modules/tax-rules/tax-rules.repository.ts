import { Injectable } from '@nestjs/common';
import { PrismaInventoryService } from '../../database/prisma-inventory.service.js';
import type { Prisma } from '@prisma/inventory-client';

@Injectable()
export class TaxRulesRepository {
  constructor(private readonly prisma: PrismaInventoryService) {}

  async create(data: Prisma.TaxRuleUncheckedCreateInput) {
    return this.prisma.taxRule.create({ data });
  }

  async findAll() {
    return this.prisma.taxRule.findMany();
  }

  async findById(id: bigint) {
    return this.prisma.taxRule.findUnique({ where: { id } });
  }

  async update(id: bigint, data: Prisma.TaxRuleUncheckedUpdateInput) {
    return this.prisma.taxRule.update({ where: { id }, data });
  }

  async deactivate(id: bigint) {
    return this.prisma.taxRule.update({
      where: { id },
      data: { isActive: false },
    });
  }
}
