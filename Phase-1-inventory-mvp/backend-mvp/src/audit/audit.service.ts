import { Injectable, Logger } from '@nestjs/common';
import { PrismaInventoryService } from '../database/prisma-inventory.service.js';

export interface AuditLogEntry {
  userId: bigint;
  action: string;
  module: string;
  entityType: string;
  entityId?: bigint;
  oldValue?: Record<string, unknown>;
  newValue?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

/**
 * Logs sensitive actions to the audit_logs table.
 * Must be called for: price changes, role changes, user CRUD,
 * stock adjustment approval/application, PO approval, transfer approval,
 * discount rule changes, tax rule changes.
 */
@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaInventoryService) {}

  async log(entry: AuditLogEntry): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          userId: entry.userId,
          action: entry.action,
          module: entry.module,
          entityType: entry.entityType,
          entityId: entry.entityId ?? null,
          oldValue: entry.oldValue ? JSON.parse(JSON.stringify(entry.oldValue, bigIntReplacer)) : undefined,
          newValue: entry.newValue ? JSON.parse(JSON.stringify(entry.newValue, bigIntReplacer)) : undefined,
          ipAddress: entry.ipAddress ?? null,
          userAgent: entry.userAgent ?? null,
        },
      });
    } catch (error) {
      // Audit logging must never crash the request — log and continue
      this.logger.error(
        `Failed to write audit log: ${entry.action} on ${entry.entityType}`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}

/**
 * JSON.stringify replacer to handle BigInt serialization
 */
function bigIntReplacer(_key: string, value: unknown): unknown {
  if (typeof value === 'bigint') {
    return value.toString();
  }
  return value;
}
