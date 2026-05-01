import { Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { PriceSchedulerRepository } from './price-scheduler.repository.js';
import { PricingService } from '../pricing/pricing.service.js';
import { CreatePriceIncrementRuleDto } from './dto/create-price-increment-rule.dto.js';
import { UpdatePriceIncrementRuleDto } from './dto/update-price-increment-rule.dto.js';
import { AuditService } from '../../audit/audit.service.js';
import { Decimal } from '@prisma/inventory-client/runtime/library';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import parseExpression from 'cron-parser';

@Injectable()
export class PriceSchedulerService implements OnModuleInit {
  private readonly logger = new Logger(PriceSchedulerService.name);

  constructor(
    private readonly schedulerRepository: PriceSchedulerRepository,
    private readonly pricingService: PricingService,
    private readonly auditService: AuditService,
    @InjectQueue('price-increment') private readonly queue: Queue,
  ) {}

  async onModuleInit() {
    this.logger.log('Initializing price scheduler, registering active rules...');
    const activeRules = await this.schedulerRepository.findActiveRules();
    for (const rule of activeRules) {
      await this.registerJob(rule.id, rule.cronExpression);
    }
  }

  private async registerJob(ruleId: bigint, cron: string) {
    await this.queue.add(
      `rule-${ruleId.toString()}`,
      { ruleId: ruleId.toString() },
      {
        jobId: `rule-${ruleId.toString()}`,
        repeat: { pattern: cron },
      },
    );
    this.logger.log(`Registered job for rule ID: ${ruleId}`);
  }

  private async removeJob(ruleId: bigint, cron: string) {
    await this.queue.removeRepeatable(`rule-${ruleId.toString()}`, {
      pattern: cron,
    });
    this.logger.log(`Removed repeatable job for rule ID: ${ruleId}`);
  }

  async create(dto: CreatePriceIncrementRuleDto, currentUserId: bigint) {
    const rule = await this.schedulerRepository.create({
      ...dto,
      skuVariantId: dto.skuVariantId ?? null,
      categoryId: dto.categoryId ?? null,
      maxPriceCap: dto.maxPriceCap ?? null,
      createdBy: currentUserId,
    });

    await this.auditService.log({
      userId: currentUserId,
      action: 'CREATE_PRICE_INCREMENT_RULE',
      module: 'PRICE_SCHEDULER',
      entityType: 'PriceIncrementRule',
      entityId: rule.id,
      newValue: { ...rule, id: rule.id.toString(), createdBy: rule.createdBy.toString() },
    });

    await this.registerJob(rule.id, rule.cronExpression);

    return rule;
  }

  async findAll() {
    return this.schedulerRepository.findAll();
  }

  async findOne(id: bigint) {
    const rule = await this.schedulerRepository.findById(id);
    if (!rule) throw new NotFoundException(`PriceIncrementRule with ID ${id} not found`);
    return rule;
  }

  async update(id: bigint, dto: UpdatePriceIncrementRuleDto, currentUserId: bigint) {
    const old = await this.findOne(id);
    
    if (dto.cronExpression && dto.cronExpression !== old.cronExpression) {
      await this.removeJob(id, old.cronExpression);
    }

    const updated = await this.schedulerRepository.update(id, dto);

    if (updated.isActive) {
      if (dto.cronExpression && dto.cronExpression !== old.cronExpression) {
        await this.registerJob(id, updated.cronExpression);
      } else if (!old.isActive && updated.isActive) {
        await this.registerJob(id, updated.cronExpression);
      }
    } else if (old.isActive && !updated.isActive) {
      await this.removeJob(id, old.cronExpression);
    }

    await this.auditService.log({
      userId: currentUserId,
      action: 'UPDATE_PRICE_INCREMENT_RULE',
      module: 'PRICE_SCHEDULER',
      entityType: 'PriceIncrementRule',
      entityId: updated.id,
      oldValue: { ...old, id: old.id.toString(), createdBy: old.createdBy.toString() },
      newValue: { ...updated, id: updated.id.toString(), createdBy: updated.createdBy.toString() },
    });

    return updated;
  }

  async remove(id: bigint, currentUserId: bigint) {
    const rule = await this.findOne(id);
    await this.schedulerRepository.deactivate(id);

    if (rule.isActive) {
      await this.removeJob(id, rule.cronExpression);
    }

    await this.auditService.log({
      userId: currentUserId,
      action: 'DEACTIVATE_PRICE_INCREMENT_RULE',
      module: 'PRICE_SCHEDULER',
      entityType: 'PriceIncrementRule',
      entityId: id,
      oldValue: { ...rule, id: rule.id.toString(), createdBy: rule.createdBy.toString() },
    });

    return { message: 'PriceIncrementRule deactivated successfully' };
  }

  /**
   * Execute a single price increment rule.
   * Finds all matching prices and applies the increment (PERCENTAGE or FIXED).
   * Respects maxPriceCap. Called by the BullMQ processor.
   */
  async executeRule(ruleId: bigint) {
    const rule = await this.schedulerRepository.findById(ruleId);
    if (!rule || !rule.isActive) {
      this.logger.warn(`Rule ${ruleId} not found or inactive, skipping.`);
      return;
    }

    const prices = await this.schedulerRepository.findPricesForRule(
      rule.skuVariantId,
      rule.categoryId,
      rule.channel,
    );

    this.logger.log(`Executing rule "${rule.name}" (ID: ${rule.id}). Matched ${prices.length} prices.`);

    let updatedCount = 0;

    for (const priceRecord of prices) {
      const currentPrice = new Decimal(priceRecord.price.toString());
      let newPrice: Decimal;

      if (rule.incrementType === 'PERCENTAGE') {
        const multiplier = new Decimal(1).plus(new Decimal(rule.incrementValue.toString()).dividedBy(100));
        newPrice = currentPrice.times(multiplier);
      } else {
        // FIXED
        newPrice = currentPrice.plus(new Decimal(rule.incrementValue.toString()));
      }

      // Enforce max price cap
      if (rule.maxPriceCap) {
        const cap = new Decimal(rule.maxPriceCap.toString());
        if (newPrice.greaterThan(cap)) {
          newPrice = cap;
        }
      }

      // Don't update if price hasn't changed
      if (newPrice.equals(currentPrice)) continue;

      await this.pricingService.update(
        priceRecord.id,
        {
          price: newPrice.toFixed(2), // Convert to string properly
          changeReason: `Auto-increment by rule "${rule.name}" (${rule.incrementType}: ${rule.incrementValue})`,
        },
        rule.createdBy,
      );

      updatedCount++;
    }

    // Calculate next run
    let nextRunAt: Date | null = null;
    try {
      // @ts-ignore: bypass cron-parser module import issues
      const interval = parseExpression.parseExpression(rule.cronExpression);
      nextRunAt = interval.next().toDate();
    } catch (e) {
      this.logger.error(`Failed to parse cron expression for rule ${rule.id}`, e);
    }

    // Update last run timestamp
    await this.schedulerRepository.updateLastRun(rule.id, nextRunAt);

    this.logger.log(`Rule "${rule.name}" complete. Updated ${updatedCount}/${prices.length} prices. Next run: ${nextRunAt}`);
  }
}
