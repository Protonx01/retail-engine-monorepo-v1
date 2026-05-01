import { Module } from '@nestjs/common';
import { PurchaseOrdersController } from './purchase-orders.controller.js';
import { PurchaseOrdersService } from './purchase-orders.service.js';
import { PurchaseOrdersRepository } from './purchase-orders.repository.js';
import { InventoryModule } from '../inventory/inventory.module.js';
import { AuditModule } from '../../audit/audit.module.js';

@Module({
  imports: [InventoryModule, AuditModule],
  controllers: [PurchaseOrdersController],
  providers: [PurchaseOrdersService, PurchaseOrdersRepository],
  exports: [PurchaseOrdersService],
})
export class PurchaseOrdersModule {}
