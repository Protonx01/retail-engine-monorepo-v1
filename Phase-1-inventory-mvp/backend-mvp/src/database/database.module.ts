import { Global, Module } from '@nestjs/common';
import { PrismaAuthService } from './prisma-auth.service.js';
import { PrismaInventoryService } from './prisma-inventory.service.js';
import { PrismaInventoryReplicaService } from './prisma-inventory-replica.service.js';
import { RedisService } from '../common/services/redis.service.js';

@Global()
@Module({
  providers: [
    PrismaAuthService,
    PrismaInventoryService,
    PrismaInventoryReplicaService,
    RedisService,
  ],
  exports: [
    PrismaAuthService,
    PrismaInventoryService,
    PrismaInventoryReplicaService,
    RedisService,
  ],
})
export class DatabaseModule {}
