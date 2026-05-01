import { Module } from '@nestjs/common';
import { StockAdjustmentsController } from './stock-adjustments.controller.js';
import { StockAdjustmentsService } from './stock-adjustments.service.js';
import { StockAdjustmentsRepository } from './stock-adjustments.repository.js';
import { InventoryModule } from '../inventory/inventory.module.js';
import { AuditModule } from '../../audit/audit.module.js';

@Module({
  imports: [InventoryModule, AuditModule],
  controllers: [StockAdjustmentsController],
  providers: [StockAdjustmentsService, StockAdjustmentsRepository],
  exports: [StockAdjustmentsService],
})
export class StockAdjustmentsModule {}
