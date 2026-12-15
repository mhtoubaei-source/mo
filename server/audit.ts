import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { SystemRole } from '../src/types/auth.ts';

export interface AuditInput {
  actorUserId: string | null;
  actorEmail: string;
  actorRoles: SystemRole[];
  action: string;
  resourceType: string;
  resourceId: string;
  oldValueSummary?: string | null;
  newValueSummary?: string | null;
  outcome: 'success' | 'denied' | 'error';
  ipAddress?: string | null;
}

export function recordAuditLog(db: DatabaseSync, input: AuditInput): void {
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO audit_logs (
      id, actor_user_id, actor_email, actor_roles_json, action,
      resource_type, resource_id, old_value_summary, new_value_summary,
      outcome, ip_address, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'log-' + crypto.randomUUID(),
    input.actorUserId,
    input.actorEmail,
    JSON.stringify(input.actorRoles),
    input.action,
    input.resourceType,
    input.resourceId,
    input.oldValueSummary ?? null,
    input.newValueSummary ?? null,
    input.outcome,
    input.ipAddress ?? null,
    now
  );
}

export interface NotificationInput {
  userId: string;
  eventType: string;
  title: string;
  message: string;
  targetType?: string | null;
  targetId?: string | null;
}

export function createNotification(db: DatabaseSync, input: NotificationInput): void {
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO notifications (
      id, user_id, event_type, title, message, target_type, target_id, is_read, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)
  `).run(
    'notif-' + crypto.randomUUID(),
    input.userId,
    input.eventType,
    input.title,
    input.message,
    input.targetType ?? null,
    input.targetId ?? null,
    now
  );
}
