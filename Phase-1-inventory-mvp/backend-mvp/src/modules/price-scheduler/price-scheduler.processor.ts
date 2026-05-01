import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { PriceSchedulerService } from './price-scheduler.service.js';

@Processor('price-increment')
export class PriceSchedulerProcessor extends WorkerHost {
  private readonly logger = new Logger(PriceSchedulerProcessor.name);

  constructor(private readonly priceSchedulerService: PriceSchedulerService) {
    super();
  }

  async process(job: Job<{ ruleId: string }>) {
    this.logger.log(`Processing price increment job for rule ID: ${job.data.ruleId}`);
    await this.priceSchedulerService.executeRule(BigInt(job.data.ruleId));
  }
}
