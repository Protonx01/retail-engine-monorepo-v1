import { Injectable, NotFoundException } from '@nestjs/common';
import { PricingRepository } from './pricing.repository.js';
import { CreatePriceDto } from './dto/create-price.dto.js';
import { UpdatePriceDto } from './dto/update-price.dto.js';
import { AuditService } from '../../audit/audit.service.js';
import { Role } from '../../common/types/roles.enum.js';
import { NoPriceConfiguredException } from '../../common/exceptions/domain.exceptions.js';
import { Prisma } from '@prisma/inventory-client';

function bigIntReplacer(_key: string, value: unknown): unknown {
  if (typeof value === 'bigint') {
    return value.toString();
  }
  return value;
}

@Injectable()
export class PricingService {
  constructor(
    private readonly pricingRepository: PricingRepository,
    private readonly auditService: AuditService,
  ) {}

  private stripMarginIfNonAdmin(price: Record<string, unknown>, userRole: Role) {
    if (userRole !== Role.SUPER_ADMIN && userRole !== Role.ADMIN) {
      const { marginPct, ...safePrice } = price;
      return safePrice;
    }
    return price;
  }

  async setPrice(dto: CreatePriceDto, currentUserId: bigint) {
    // Check if a price already exists to log old value
    const existing = await this.pricingRepository.resolvePrice(
      dto.skuVariantId,
      dto.locationId ?? null,
      dto.channel,
      dto.minQuantity ?? 1,
    );

    const productPrice = await this.pricingRepository.setPriceAtomically(
      {
        skuVariantId: dto.skuVariantId,
        locationId: dto.locationId ?? null,
        channel: dto.channel,
        price: dto.price,
        marginPct: dto.marginPct ?? null,
        minQuantity: dto.minQuantity ?? 1,
        updatedBy: currentUserId,
      },
      {
        skuVariantId: dto.skuVariantId,
        locationId: dto.locationId ?? null,
        channel: dto.channel,
        oldPrice: existing?.price ?? 0,
        newPrice: dto.price,
        changeReason: dto.changeReason ?? null,
        changeType: existing ? 'UPDATE' : 'INITIAL',
        changedBy: currentUserId,
      },
      {
        userId: currentUserId,
        action: existing ? 'UPDATE_PRICE' : 'SET_PRICE',
        module: 'PRICING',
        entityType: 'ProductPrice',
        oldValue: existing ? JSON.parse(JSON.stringify(existing, bigIntReplacer)) as Prisma.InputJsonValue : undefined,
      }
    );

    return productPrice;
  }

  async findAll(userRole: Role) {
    const prices = await this.pricingRepository.findAll();
    return prices.map(p => this.stripMarginIfNonAdmin(p as unknown as Record<string, unknown>, userRole));
  }

  async findOne(id: bigint, userRole: Role) {
    const price = await this.pricingRepository.findById(id);
    if (!price) throw new NotFoundException(`Price with ID ${id} not found`);
    return this.stripMarginIfNonAdmin(price as unknown as Record<string, unknown>, userRole);
  }

  async resolvePrice(skuVariantId: bigint, locationId: bigint | null, channel: string, quantity: number, userRole: Role) {
    const price = await this.pricingRepository.resolvePrice(skuVariantId, locationId, channel, quantity);
    if (!price) throw new NoPriceConfiguredException(skuVariantId.toString(), channel);
    return this.stripMarginIfNonAdmin(price as unknown as Record<string, unknown>, userRole);
  }

  async update(id: bigint, dto: UpdatePriceDto, currentUserId: bigint) {
    const oldPrice = await this.pricingRepository.findById(id);
    if (!oldPrice) throw new NotFoundException();

    const updated = await this.pricingRepository.updatePriceAtomically(
      id,
      {
        ...dto,
        updatedBy: currentUserId,
      },
      dto.price !== undefined ? {
        skuVariantId: oldPrice.skuVariantId,
        locationId: oldPrice.locationId,
        channel: oldPrice.channel,
        oldPrice: oldPrice.price,
        newPrice: dto.price,
        changeReason: dto.changeReason ?? null,
        changeType: 'UPDATE',
        changedBy: currentUserId,
      } : null,
      {
        userId: currentUserId,
        action: 'UPDATE_PRICE',
        module: 'PRICING',
        entityType: 'ProductPrice',
        oldValue: JSON.parse(JSON.stringify(oldPrice, bigIntReplacer)) as Prisma.InputJsonValue,
      }
    );

    return updated;
  }

  async remove(id: bigint, currentUserId: bigint) {
    const price = await this.pricingRepository.findById(id);
    if (!price) throw new NotFoundException();

    await this.pricingRepository.delete(id);

    await this.auditService.log({
      userId: currentUserId,
      action: 'DELETE_PRICE',
      module: 'PRICING',
      entityType: 'ProductPrice',
      entityId: id,
      oldValue: { ...price, id: price.id.toString(), price: price.price.toString() },
    });

    return { message: 'Price deleted successfully' };
  }

  async getPriceHistory(skuVariantId: bigint) {
    return this.pricingRepository.findPriceHistory(skuVariantId);
  }
}
