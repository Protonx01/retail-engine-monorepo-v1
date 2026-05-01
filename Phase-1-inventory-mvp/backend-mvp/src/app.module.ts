import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { BullModule } from '@nestjs/bullmq';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { DatabaseModule } from './database/database.module.js';
import { AuditModule } from './audit/audit.module.js';
import configuration from './config/configuration.js';
import { envValidationSchema } from './config/env-validation.schema.js';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard.js';
import { RolesGuard } from './common/guards/roles.guard.js';
import { ResponseInterceptor } from './common/interceptors/response.interceptor.js';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter.js';
import { RolesModule } from './modules/roles/roles.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { LocationsModule } from './modules/locations/locations.module.js';
import { SuppliersModule } from './modules/suppliers/suppliers.module.js';
import { CustomersModule } from './modules/customers/customers.module.js';
import { CategoriesModule } from './modules/categories/categories.module.js';
import { TaxRulesModule } from './modules/tax-rules/tax-rules.module.js';
import { ProductsModule } from './modules/products/products.module.js';
import { PricingModule } from './modules/pricing/pricing.module.js';
import { PriceSchedulerModule } from './modules/price-scheduler/price-scheduler.module.js';
import { LedgerModule } from './modules/ledger/ledger.module.js';
import { InventoryModule } from './modules/inventory/inventory.module.js';
import { PurchaseOrdersModule } from './modules/purchase-orders/purchase-orders.module.js';
import { StockTransfersModule } from './modules/stock-transfers/stock-transfers.module.js';
import { StockAdjustmentsModule } from './modules/stock-adjustments/stock-adjustments.module.js';
import { ReportsModule } from './modules/reports/reports.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      validationSchema: envValidationSchema,
    }),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          host: config.get<string>('redis.host', 'localhost'),
          port: config.get<number>('redis.port', 6379),
          password: config.get<string>('redis.password'),
        },
      }),
    }),
    DatabaseModule,
    AuditModule,
    RolesModule,
    UsersModule,
    AuthModule,
    LocationsModule,
    SuppliersModule,
    CustomersModule,
    CategoriesModule,
    TaxRulesModule,
    ProductsModule,
    PricingModule,
    PriceSchedulerModule,
    LedgerModule,
    InventoryModule,
    PurchaseOrdersModule,
    StockTransfersModule,
    StockAdjustmentsModule,
    ReportsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // Global guards — registered in order: JWT first, then Roles
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    // Global interceptor — wraps all responses
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
    // Global exception filter — catches all unhandled errors
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
  ],
})
export class AppModule {}
