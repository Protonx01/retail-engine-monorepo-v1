import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { SkuVariantsRepository } from './sku-variants.repository.js';
import { CreateSkuVariantDto } from './dto/create-sku-variant.dto.js';
import { UpdateSkuVariantDto } from './dto/update-sku-variant.dto.js';
import { AuditService } from '../../../audit/audit.service.js';
import { Prisma } from '@prisma/inventory-client';

@Injectable()
export class SkuVariantsService {
  constructor(
    private readonly skuVariantsRepository: SkuVariantsRepository,
    private readonly auditService: AuditService,
  ) {}

  async create(dto: CreateSkuVariantDto, currentUserId: bigint) {
    try {
      const skuVariant = await this.skuVariantsRepository.create({ ...dto, createdBy: currentUserId });
      await this.auditService.log({
        userId: currentUserId,
        action: 'CREATE_SKU_VARIANT',
        module: 'PRODUCTS',
        entityType: 'SkuVariant',
        entityId: skuVariant.id,
        newValue: { ...skuVariant, id: skuVariant.id.toString(), createdBy: skuVariant.createdBy.toString(), unitsPerPack: skuVariant.unitsPerPack.toString() },
      });
      return skuVariant;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException(`SKU or Barcode already exists`);
      }
      throw error;
    }
  }

  async findAll() {
    return this.skuVariantsRepository.findAll();
  }

  async findOne(id: bigint) {
    const skuVariant = await this.skuVariantsRepository.findById(id);
    if (!skuVariant) throw new NotFoundException(`SkuVariant with ID ${id} not found`);
    return skuVariant;
  }

  async update(id: bigint, dto: UpdateSkuVariantDto, currentUserId: bigint) {
    const old = await this.skuVariantsRepository.findByIdBasic(id);
    if (!old) throw new NotFoundException();
    try {
      const updated = await this.skuVariantsRepository.update(id, dto);
      await this.auditService.log({
        userId: currentUserId,
        action: 'UPDATE_SKU_VARIANT',
        module: 'PRODUCTS',
        entityType: 'SkuVariant',
        entityId: updated.id,
        oldValue: { ...old, id: old.id.toString(), createdBy: old.createdBy.toString(), unitsPerPack: old.unitsPerPack.toString() },
        newValue: { ...updated, id: updated.id.toString(), createdBy: updated.createdBy.toString(), unitsPerPack: updated.unitsPerPack.toString() },
      });
      return updated;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException(`SKU or Barcode already exists`);
      }
      throw error;
    }
  }

  async remove(id: bigint, currentUserId: bigint) {
    const skuVariant = await this.skuVariantsRepository.findByIdBasic(id);
    if (!skuVariant) throw new NotFoundException();
    await this.skuVariantsRepository.softDelete(id);
    await this.auditService.log({
      userId: currentUserId,
      action: 'DEACTIVATE_SKU_VARIANT',
      module: 'PRODUCTS',
      entityType: 'SkuVariant',
      entityId: id,
      oldValue: { ...skuVariant, id: skuVariant.id.toString(), createdBy: skuVariant.createdBy.toString(), unitsPerPack: skuVariant.unitsPerPack.toString() },
    });
    return { message: 'SkuVariant deactivated successfully' };
  }
}
