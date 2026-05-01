import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { ReportsRepository } from './reports.repository.js';
import * as fs from 'fs';
import * as path from 'path';
import handlebars from 'handlebars';
import puppeteer from 'puppeteer';

@Processor('daily-report')
@Injectable()
export class DailyReportProcessor extends WorkerHost implements OnModuleInit {
  private readonly logger = new Logger(DailyReportProcessor.name);

  constructor(
    @InjectQueue('daily-report') private readonly reportQueue: Queue,
    private readonly configService: ConfigService,
    private readonly reportsRepository: ReportsRepository,
  ) {
    super();
  }

  async onModuleInit() {
    const cron = this.configService.get<string>('reports.dailyCron') || '59 23 * * *';
    
    const repeatableJobs = await this.reportQueue.getRepeatableJobs();
    for (const job of repeatableJobs) {
      await this.reportQueue.removeRepeatableByKey(job.key);
    }

    await this.reportQueue.add(
      'generate-daily-reports',
      {},
      {
        repeat: { pattern: cron },
        jobId: 'daily-report-job',
      },
    );
    this.logger.log(`Registered daily report job with cron: ${cron}`);
  }

  async process() {
    this.logger.log('Starting daily report generation...');
    
    try {
      const storagePath = this.configService.get<string>('reports.storagePath') || './storage/reports';
      const today = new Date().toISOString().split('T')[0]!;
      
      const locations = await this.reportsRepository.getAllActiveLocations();
      
      for (const location of locations) {
        const dirPath = path.resolve(storagePath, today);
        if (!fs.existsSync(dirPath)) {
          fs.mkdirSync(dirPath, { recursive: true });
        }
        
        const filePath = path.resolve(dirPath, `${location.id}.pdf`);

        const templatePath = path.resolve(__dirname, 'templates', 'daily-report.hbs');
        const templateSource = fs.readFileSync(templatePath, 'utf8');
        const template = handlebars.compile(templateSource);

        const reportData = {
          locationId: location.id.toString(),
          date: today,
          totalSales: '0.00',
          totalCost: '0.00',
          grossProfit: '0.00',
          netProfit: '0.00',
          shrinkageLoss: '0.00',
          totalOrders: 0,
          timestamp: new Date().toISOString(),
        };

        const html = template(reportData);

        const browser = await puppeteer.launch({
          args: ['--no-sandbox', '--disable-setuid-sandbox'],
        });
        const page = await browser.newPage();
        await page.setContent(html, { waitUntil: 'networkidle0' });
        
        await page.pdf({
          path: filePath,
          format: 'A4',
          printBackground: true,
          margin: { top: '20px', bottom: '20px', left: '20px', right: '20px' }
        });

        await browser.close();
        
        this.logger.log(`Generated daily report PDF for location ${location.id} at ${filePath}`);
      }
      
      this.logger.log('Daily report generation completed successfully.');
    } catch (error) {
      this.logger.error('Failed to generate daily reports', error instanceof Error ? error.stack : String(error));
    }
  }
}
