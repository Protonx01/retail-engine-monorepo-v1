import { Module } from '@nestjs/common';
import { TaxRulesController } from './tax-rules.controller.js';
import { TaxRulesService } from './tax-rules.service.js';
import { TaxRulesRepository } from './tax-rules.repository.js';

@Module({
  controllers: [TaxRulesController],
  providers: [TaxRulesService, TaxRulesRepository],
  exports: [TaxRulesService],
})
export class TaxRulesModule {}
