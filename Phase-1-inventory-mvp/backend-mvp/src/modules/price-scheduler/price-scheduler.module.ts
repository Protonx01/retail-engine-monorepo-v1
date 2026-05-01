import { Module } from '@nestjs/common';
import { PriceSchedulerController } from './price-scheduler.controller.js';
import { PriceSchedulerService } from './price-scheduler.service.js';
import { PriceSchedulerRepository } from './price-scheduler.repository.js';
import { PricingModule } from '../pricing/pricing.module.js';
import { BullModule } from '@nestjs/bullmq';
import { PriceSchedulerProcessor } from './price-scheduler.processor.js';

@Module({
  imports: [
    PricingModule,
    BullModule.registerQueue({
      name: 'price-increment',
    }),
  ],
  controllers: [PriceSchedulerController],
  providers: [PriceSchedulerService, PriceSchedulerRepository, PriceSchedulerProcessor],
  exports: [PriceSchedulerService],
})
export class PriceSchedulerModule {}
