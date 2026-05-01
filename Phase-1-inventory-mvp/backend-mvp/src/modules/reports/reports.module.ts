import { Module } from '@nestjs/common';
import { ReportsController } from './reports.controller.js';
import { ReportsService } from './reports.service.js';
import { ReportsRepository } from './reports.repository.js';
import { BullModule } from '@nestjs/bullmq';
import { DailyReportProcessor } from './daily-report.processor.js';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'daily-report',
    }),
  ],
  controllers: [ReportsController],
  providers: [ReportsService, ReportsRepository, DailyReportProcessor],
  exports: [ReportsService],
})
export class ReportsModule {}
