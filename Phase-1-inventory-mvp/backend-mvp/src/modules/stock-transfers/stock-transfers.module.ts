import { Module } from '@nestjs/common';
import { StockTransfersController } from './stock-transfers.controller.js';
import { StockTransfersService } from './stock-transfers.service.js';
import { StockTransfersRepository } from './stock-transfers.repository.js';
import { InventoryModule } from '../inventory/inventory.module.js';
import { AuditModule } from '../../audit/audit.module.js';

@Module({
  imports: [InventoryModule, AuditModule],
  controllers: [StockTransfersController],
  providers: [StockTransfersService, StockTransfersRepository],
  exports: [StockTransfersService],
})
export class StockTransfersModule {}
