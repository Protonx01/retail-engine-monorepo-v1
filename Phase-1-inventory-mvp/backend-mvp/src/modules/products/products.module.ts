import { Module } from '@nestjs/common';
import { ProductsController } from './products.controller.js';
import { ProductsService } from './products.service.js';
import { ProductsRepository } from './products.repository.js';
import { SkuVariantsController } from './sku-variants/sku-variants.controller.js';
import { SkuVariantsService } from './sku-variants/sku-variants.service.js';
import { SkuVariantsRepository } from './sku-variants/sku-variants.repository.js';

@Module({
  controllers: [ProductsController, SkuVariantsController],
  providers: [ProductsService, ProductsRepository, SkuVariantsService, SkuVariantsRepository],
  exports: [ProductsService, SkuVariantsService],
})
export class ProductsModule {}
