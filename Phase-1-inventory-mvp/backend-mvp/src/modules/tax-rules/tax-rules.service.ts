import { Injectable, NotFoundException } from '@nestjs/common';
import { TaxRulesRepository } from './tax-rules.repository.js';
import { CreateTaxRuleDto } from './dto/create-tax-rule.dto.js';
import { UpdateTaxRuleDto } from './dto/update-tax-rule.dto.js';
import { AuditService } from '../../audit/audit.service.js';

@Injectable()
export class TaxRulesService {
  constructor(
    private readonly taxRulesRepository: TaxRulesRepository,
    private readonly auditService: AuditService,
  ) {}

  async create(dto: CreateTaxRuleDto, currentUserId: bigint) {
    const taxRule = await this.taxRulesRepository.create({ ...dto, createdBy: currentUserId });
    await this.auditService.log({
      userId: currentUserId,
      action: 'CREATE_TAX_RULE',
      module: 'TAX_RULES',
      entityType: 'TaxRule',
      entityId: taxRule.id,
      newValue: { ...taxRule, id: taxRule.id.toString(), createdBy: taxRule.createdBy.toString() },
    });
    return taxRule;
  }

  async findAll() {
    return this.taxRulesRepository.findAll();
  }

  async findOne(id: bigint) {
    const taxRule = await this.taxRulesRepository.findById(id);
    if (!taxRule) throw new NotFoundException(`TaxRule with ID ${id} not found`);
    return taxRule;
  }

  async update(id: bigint, dto: UpdateTaxRuleDto, currentUserId: bigint) {
    const old = await this.findOne(id);
    const updated = await this.taxRulesRepository.update(id, dto);
    await this.auditService.log({
      userId: currentUserId,
      action: 'UPDATE_TAX_RULE',
      module: 'TAX_RULES',
      entityType: 'TaxRule',
      entityId: updated.id,
      oldValue: { ...old, id: old.id.toString(), createdBy: old.createdBy.toString() },
      newValue: { ...updated, id: updated.id.toString(), createdBy: updated.createdBy.toString() },
    });
    return updated;
  }

  async remove(id: bigint, currentUserId: bigint) {
    const taxRule = await this.findOne(id);
    await this.taxRulesRepository.deactivate(id);
    await this.auditService.log({
      userId: currentUserId,
      action: 'DEACTIVATE_TAX_RULE',
      module: 'TAX_RULES',
      entityType: 'TaxRule',
      entityId: id,
      oldValue: { ...taxRule, id: taxRule.id.toString(), createdBy: taxRule.createdBy.toString() },
    });
    return { message: 'TaxRule deactivated successfully' };
  }
}
