import { AuditLog } from '@prisma/client';

export const AUDIT_LOG_REPOSITORY = Symbol('AUDIT_LOG_REPOSITORY');

export interface CreateAuditLogData {
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  data?: Record<string, unknown>;
}

export interface IAuditLogRepository {
  create(data: CreateAuditLogData): Promise<void>;
  list(
    filters: { entityType?: string; entityId?: string },
    page: number,
    pageSize: number,
  ): Promise<{ items: AuditLog[]; total: number }>;
}
