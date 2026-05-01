import { Injectable, Logger } from '@nestjs/common';
import { ReportsRepository } from './reports.repository.js';
import { Prisma } from '@prisma/inventory-client';
import { Role } from '../../common/types/roles.enum.js';

@Injectable()
export class ReportsService {
  private readonly logger = new Logger(ReportsService.name);

  constructor(private readonly reportsRepository: ReportsRepository) {}

  async getDailyReport(locationId: bigint | undefined, date: string, userLocationId?: bigint | null) {
    const reportLocationId = locationId || userLocationId;

    if (userLocationId && locationId && userLocationId !== locationId) {
      // If a non-admin user requests a different location, just return empty or error.
      // But we'll just force it to their location for safety.
      return { data: [], message: 'Access restricted to assigned location' };
    }

    // Since `pos_db` is not part of this schema, we return a mocked structure
    // that would normally read from daily_reports table.
    return {
      date,
      locationId: reportLocationId?.toString(),
      totalSales: '0.00',
      totalCost: '0.00',
      grossProfit: '0.00',
      netProfit: '0.00',
      message: 'Daily reports generation requires pos_db integration',
    };
  }

  async getSalesReport(startDate: string, endDate: string, locationId?: bigint, userLocationId?: bigint | null) {
    const reportLocationId = locationId || userLocationId;

    if (userLocationId && locationId && userLocationId !== locationId) {
      return { data: [], total: 0 };
    }

    // Since orders table is in pos_db, we return empty data.
    return {
      data: [],
      total: 0,
      message: 'Sales reporting requires pos_db integration',
    };
  }

  async getStockReport(locationId?: bigint, userLocationId?: bigint | null, userRole?: string, skip?: number, take?: number) {
    const reportLocationId = locationId || userLocationId;

    if (userLocationId && locationId && userLocationId !== locationId) {
      return { data: [], total: 0 };
    }

    const where: Prisma.StockWhereInput = {};
    if (reportLocationId) {
      where.locationId = reportLocationId;
    }

    const result = await this.reportsRepository.getStock(where, skip, take);

    if (userRole !== Role.ADMIN && userRole !== Role.SUPER_ADMIN) {
      result.data.forEach((item: any) => {
        if (item.skuVariant?.product) {
          delete item.skuVariant.product.baseCost;
        }
        // In case prices are ever joined in the future
        if (item.skuVariant?.productPrices) {
          item.skuVariant.productPrices.forEach((price: any) => {
            delete price.marginPct;
          });
        }
      });
    }

    return result;
  }
}
