import { Controller, Get, Query, DefaultValuePipe, ParseIntPipe, BadRequestException } from '@nestjs/common';
import { ReportsService } from './reports.service.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { Role } from '../../common/types/roles.enum.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';

@Controller('reports')
@Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  // TODO: Data-Driven JSON API approach (serving raw data for interactive web dashboards) will be implemented in a later phase.
  @Get('daily')
  async getDailyReport(
    @Query('date') date: string,
    @Query('locationId') locationId?: string,
    @CurrentUser('locationId') userLocationId?: bigint | null,
  ) {
    if (!date) {
      throw new BadRequestException('Date is required (YYYY-MM-DD)');
    }
    return this.reportsService.getDailyReport(
      locationId ? BigInt(locationId) : undefined,
      date,
      userLocationId
    );
  }

  // TODO: Data-Driven JSON API approach (serving raw data for interactive web dashboards) will be implemented in a later phase.
  @Get('sales')
  async getSalesReport(
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('locationId') locationId?: string,
    @CurrentUser('locationId') userLocationId?: bigint | null,
  ) {
    if (!startDate || !endDate) {
      throw new BadRequestException('startDate and endDate are required');
    }
    return this.reportsService.getSalesReport(
      startDate,
      endDate,
      locationId ? BigInt(locationId) : undefined,
      userLocationId
    );
  }

  // TODO: Data-Driven JSON API approach (serving raw data for interactive web dashboards) will be implemented in a later phase.
  @Get('stock')
  async getStockReport(
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Query('take', new DefaultValuePipe(50), ParseIntPipe) take: number,
    @Query('locationId') locationId?: string,
    @CurrentUser('locationId') userLocationId?: bigint | null,
    @CurrentUser('role') userRole?: string,
  ) {
    return this.reportsService.getStockReport(
      locationId ? BigInt(locationId) : undefined,
      userLocationId,
      userRole,
      skip,
      take
    );
  }
}
