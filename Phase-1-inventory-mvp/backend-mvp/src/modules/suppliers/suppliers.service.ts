import { Injectable, NotFoundException } from '@nestjs/common';
import { SuppliersRepository } from './suppliers.repository.js';
import { CreateSupplierDto } from './dto/create-supplier.dto.js';
import { UpdateSupplierDto } from './dto/update-supplier.dto.js';
import { AuditService } from '../../audit/audit.service.js';

@Injectable()
export class SuppliersService {
  constructor(
    private readonly suppliersRepository: SuppliersRepository,
    private readonly auditService: AuditService,
  ) {}

  async create(createSupplierDto: CreateSupplierDto, currentUserId: bigint) {
    const supplier = await this.suppliersRepository.create({
      ...createSupplierDto,
      createdBy: currentUserId,
    });

    await this.auditService.log({
      userId: currentUserId,
      action: 'CREATE_SUPPLIER',
      module: 'SUPPLIERS',
      entityType: 'Supplier',
      entityId: supplier.id,
      newValue: { ...supplier, id: supplier.id.toString(), createdBy: supplier.createdBy.toString() },
    });

    return supplier;
  }

  async findAll() {
    return this.suppliersRepository.findAll();
  }

  async findOne(id: bigint) {
    const supplier = await this.suppliersRepository.findById(id);
    if (!supplier) throw new NotFoundException(`Supplier with ID ${id} not found`);
    return supplier;
  }

  async update(id: bigint, updateSupplierDto: UpdateSupplierDto, currentUserId: bigint) {
    const oldSupplier = await this.findOne(id);
    const updatedSupplier = await this.suppliersRepository.update(id, updateSupplierDto);

    await this.auditService.log({
      userId: currentUserId,
      action: 'UPDATE_SUPPLIER',
      module: 'SUPPLIERS',
      entityType: 'Supplier',
      entityId: updatedSupplier.id,
      oldValue: { ...oldSupplier, id: oldSupplier.id.toString(), createdBy: oldSupplier.createdBy.toString() },
      newValue: { ...updatedSupplier, id: updatedSupplier.id.toString(), createdBy: updatedSupplier.createdBy.toString() },
    });

    return updatedSupplier;
  }

  async remove(id: bigint, currentUserId: bigint) {
    const supplier = await this.findOne(id);
    await this.suppliersRepository.softDelete(id);

    await this.auditService.log({
      userId: currentUserId,
      action: 'DEACTIVATE_SUPPLIER',
      module: 'SUPPLIERS',
      entityType: 'Supplier',
      entityId: id,
      oldValue: { ...supplier, id: supplier.id.toString(), createdBy: supplier.createdBy.toString() },
    });

    return { message: 'Supplier deactivated successfully' };
  }
}
