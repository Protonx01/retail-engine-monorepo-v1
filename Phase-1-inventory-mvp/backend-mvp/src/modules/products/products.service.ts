import { Injectable, NotFoundException } from '@nestjs/common';
import { ProductsRepository } from './products.repository.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { AuditService } from '../../audit/audit.service.js';
import { Role } from '../../common/types/roles.enum.js';

@Injectable()
export class ProductsService {
  constructor(
    private readonly productsRepository: ProductsRepository,
    private readonly auditService: AuditService,
  ) {}

  private stripCostIfNonAdmin(product: Record<string, unknown>, userRole: Role) {
    if (userRole !== Role.SUPER_ADMIN && userRole !== Role.ADMIN) {
      const { baseCost, ...safeProduct } = product;
      return safeProduct;
    }
    return product;
  }

  async create(dto: CreateProductDto, currentUserId: bigint) {
    const product = await this.productsRepository.create({ ...dto, createdBy: currentUserId });
    await this.auditService.log({
      userId: currentUserId, action: 'CREATE_PRODUCT', module: 'PRODUCTS',
      entityType: 'Product', entityId: product.id,
      newValue: { ...product, id: product.id.toString(), createdBy: product.createdBy.toString(), baseCost: product.baseCost.toString() },
    });
    return product;
  }

  async findAll(userRole: Role) {
    const products = await this.productsRepository.findAll();
    return products.map(p => this.stripCostIfNonAdmin(p as unknown as Record<string, unknown>, userRole));
  }

  async findOne(id: bigint, userRole: Role) {
    const product = await this.productsRepository.findById(id);
    if (!product) throw new NotFoundException(`Product with ID ${id} not found`);
    return this.stripCostIfNonAdmin(product as unknown as Record<string, unknown>, userRole);
  }

  async update(id: bigint, dto: UpdateProductDto, currentUserId: bigint) {
    const old = await this.productsRepository.findByIdBasic(id);
    if (!old) throw new NotFoundException();
    const updated = await this.productsRepository.update(id, dto);
    await this.auditService.log({
      userId: currentUserId, action: 'UPDATE_PRODUCT', module: 'PRODUCTS',
      entityType: 'Product', entityId: updated.id,
      oldValue: { ...old, id: old.id.toString(), createdBy: old.createdBy.toString(), baseCost: old.baseCost.toString() },
      newValue: { ...updated, id: updated.id.toString(), createdBy: updated.createdBy.toString(), baseCost: updated.baseCost.toString() },
    });
    return updated;
  }

  async remove(id: bigint, currentUserId: bigint) {
    const product = await this.productsRepository.findByIdBasic(id);
    if (!product) throw new NotFoundException();
    await this.productsRepository.softDelete(id);
    await this.auditService.log({
      userId: currentUserId, action: 'DEACTIVATE_PRODUCT', module: 'PRODUCTS',
      entityType: 'Product', entityId: id,
      oldValue: { ...product, id: product.id.toString(), createdBy: product.createdBy.toString(), baseCost: product.baseCost.toString() },
    });
    return { message: 'Product deactivated successfully' };
  }
}
