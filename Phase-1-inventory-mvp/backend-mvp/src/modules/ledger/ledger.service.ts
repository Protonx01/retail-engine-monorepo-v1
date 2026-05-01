import { Injectable, NotFoundException } from '@nestjs/common';
import { LedgerRepository } from './ledger.repository.js';

@Injectable()
export class LedgerService {
  constructor(private readonly ledgerRepository: LedgerRepository) {}

  async findAll(
    skip?: number,
    take?: number,
    skuVariantId?: bigint,
    locationId?: bigint,
    referenceType?: string,
    referenceId?: bigint,
    userLocationId?: bigint | null,
  ) {
    const where: any = {};
    if (skuVariantId) where.skuVariantId = skuVariantId;
    
    if (userLocationId) {
      where.locationId = userLocationId;
    } else if (locationId) {
      where.locationId = locationId;
    }

    if (referenceType) where.referenceType = referenceType;
    if (referenceId) where.referenceId = referenceId;

    return this.ledgerRepository.findAll(skip, take, where);
  }

  async findOne(id: bigint) {
    const entry = await this.ledgerRepository.findById(id);
    if (!entry) {
      throw new NotFoundException(`Ledger entry with ID ${id} not found`);
    }
    return entry;
  }
}
