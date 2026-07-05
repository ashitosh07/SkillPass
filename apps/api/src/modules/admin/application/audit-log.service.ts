import { Inject, Injectable } from '@nestjs/common';
import { AuditLog } from '@prisma/client';
import { AUDIT_LOG_REPOSITORY, CreateAuditLogData, IAuditLogRepository } from './ports';

export interface AuditLogView {
  id: string;
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  data: unknown;
  createdAt: Date;
}

const toView = (a: AuditLog): AuditLogView => ({
  id: a.id,
  actorId: a.actorId,
  action: a.action,
  entityType: a.entityType,
  entityId: a.entityId,
  data: a.data,
  createdAt: a.createdAt,
});

@Injectable()
export class AuditLogService {
  constructor(@Inject(AUDIT_LOG_REPOSITORY) private readonly repo: IAuditLogRepository) {}

  record(data: CreateAuditLogData): Promise<void> {
    return this.repo.create(data);
  }

  async list(entityType: string | undefined, entityId: string | undefined, page: number, pageSize: number) {
    const { items, total } = await this.repo.list({ entityType, entityId }, page, pageSize);
    return { items: items.map(toView), page, pageSize, total };
  }
}
