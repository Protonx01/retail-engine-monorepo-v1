import { Injectable, Logger } from '@nestjs/common';
import { InventoryRepository, StockMutationParams } from './inventory.repository.js';
import { Prisma } from '@prisma/inventory-client';

@Injectable()
export class InventoryService {
  private readonly logger = new Logger(InventoryService.name);

  constructor(private readonly inventoryRepository: InventoryRepository) {}



  async addStock(params: StockMutationParams) {
    const stock = await this.inventoryRepository.addStock(params);
    return stock;
  }

  async addStockBatch(paramsList: StockMutationParams[]) {
    const stocks = await this.inventoryRepository.addStockBatch(paramsList);
    return stocks;
  }

  async deductStock(params: StockMutationParams) {
    const stock = await this.inventoryRepository.deductStock(params);
    return stock;
  }

  async transferOut(params: StockMutationParams) {
    const stock = await this.inventoryRepository.transferOut(params);
    return stock;
  }

  async transferOutBatch(paramsList: StockMutationParams[]) {
    const stocks = await this.inventoryRepository.transferOutBatch(paramsList);
    return stocks;
  }

  async transferIn(params: StockMutationParams) {
    const stock = await this.inventoryRepository.transferIn(params);
    return stock;
  }

  async transferInBatch(paramsList: StockMutationParams[]) {
    const stocks = await this.inventoryRepository.transferInBatch(paramsList);
    return stocks;
  }

  async applyAdjustment(params: StockMutationParams, isPositive: boolean) {
    const stock = await this.inventoryRepository.applyAdjustment(params, isPositive);
    return stock;
  }

  async applyAdjustmentBatch(paramsList: { params: StockMutationParams; isPositive: boolean }[]) {
    const stocks = await this.inventoryRepository.applyAdjustmentBatch(paramsList);
    return stocks;
  }

  async findStock(skip?: number, take?: number, skuVariantId?: bigint, locationId?: bigint, userLocationId?: bigint | null) {
    const where: any = {};
    if (skuVariantId) where.skuVariantId = skuVariantId;

    if (userLocationId) {
      where.locationId = userLocationId;
    } else if (locationId) {
      where.locationId = locationId;
    }

    return this.inventoryRepository.findStock(where, skip, take);
  }

  async setThreshold(data: Omit<Prisma.LowStockThresholdUncheckedCreateInput, 'id' | 'createdAt' | 'updatedAt'>) {
    return this.inventoryRepository.setThreshold(data as Prisma.LowStockThresholdUncheckedCreateInput);
  }

  async findAlerts(status?: string, userLocationId?: bigint | null) {
    const where: any = {};
    if (status) where.status = status;
    if (userLocationId) where.locationId = userLocationId;
    return this.inventoryRepository.findAlerts(where);
  }
}
