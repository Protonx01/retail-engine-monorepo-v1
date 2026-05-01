import { Injectable, NotFoundException } from '@nestjs/common';
import { CategoriesRepository } from './categories.repository.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { UpdateCategoryDto } from './dto/update-category.dto.js';
import { AuditService } from '../../audit/audit.service.js';

@Injectable()
export class CategoriesService {
  constructor(
    private readonly categoriesRepository: CategoriesRepository,
    private readonly auditService: AuditService,
  ) {}

  async create(createCategoryDto: CreateCategoryDto, currentUserId: bigint) {
    const category = await this.categoriesRepository.create({
      ...createCategoryDto,
      createdBy: currentUserId,
    });

    await this.auditService.log({
      userId: currentUserId,
      action: 'CREATE_CATEGORY',
      module: 'CATEGORIES',
      entityType: 'Category',
      entityId: category.id,
      newValue: { ...category, id: category.id.toString(), createdBy: category.createdBy.toString() },
    });

    return category;
  }

  async findAll() {
    return this.categoriesRepository.findAll();
  }

  async findOne(id: bigint) {
    const category = await this.categoriesRepository.findById(id);
    if (!category) throw new NotFoundException(`Category with ID ${id} not found`);
    return category;
  }

  async update(id: bigint, updateCategoryDto: UpdateCategoryDto, currentUserId: bigint) {
    const oldCategory = await this.findOne(id);
    const updatedCategory = await this.categoriesRepository.update(id, updateCategoryDto);

    await this.auditService.log({
      userId: currentUserId,
      action: 'UPDATE_CATEGORY',
      module: 'CATEGORIES',
      entityType: 'Category',
      entityId: updatedCategory.id,
      oldValue: { ...oldCategory, id: oldCategory.id.toString(), createdBy: oldCategory.createdBy.toString() },
      newValue: { ...updatedCategory, id: updatedCategory.id.toString(), createdBy: updatedCategory.createdBy.toString() },
    });

    return updatedCategory;
  }

  async remove(id: bigint, currentUserId: bigint) {
    const category = await this.findOne(id);
    await this.categoriesRepository.softDelete(id);

    await this.auditService.log({
      userId: currentUserId,
      action: 'DELETE_CATEGORY',
      module: 'CATEGORIES',
      entityType: 'Category',
      entityId: id,
      oldValue: { ...category, id: category.id.toString(), createdBy: category.createdBy.toString() },
    });

    return { message: 'Category deleted successfully' };
  }
}
