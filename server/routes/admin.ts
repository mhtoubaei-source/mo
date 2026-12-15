import { Router } from 'express';
import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { z } from 'zod';
import { systemRoleSchema } from '../../src/lib/validation.ts';
import { loadUserById, requireAuth, requirePermission, type AuthenticatedRequest } from '../middleware.ts';
import { createNotification, recordAuditLog } from '../audit.ts';
import type { SystemRole } from '../../src/types/auth.ts';

const roleMutationSchema = z.object({
  roleSlug: systemRoleSchema,
  action: z.enum(['grant', 'revoke']),
  scopeCenterId: z.string().trim().nullable().optional(),
});

const statusMutationSchema = z.object({
  status: z.enum(['active', 'pending_verification', 'suspended']),
});

export function createAdminRouter(db: DatabaseSync): Router {
  const router = Router();

  router.get('/roles', requireAuth, (_req, res) => {
    const roles = db.prepare('SELECT slug, name_fa, description FROM roles').all();
    res.json({ roles });
  });

  // Lookup reviewers/supervisors for research workflow assignment without exposing full admin management
  router.get('/directory', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.authUser?.permissions.manageResearchWorkflow && !req.authUser?.permissions.manageUsersAndRoles) {
      res.status(403).json({ error: 'دسترسی غیرمجاز' });
      return;
    }
    const rows = db
      .prepare(`
        SELECT u.id, u.full_name, u.email, u.status,
               GROUP_CONCAT(ur.role_slug) as role_list
        FROM users u
        LEFT JOIN user_roles ur ON ur.user_id = u.id
        WHERE u.status = 'active'
        GROUP BY u.id
      `)
      .all() as Array<{ id: string; full_name: string; email: string; status: string; role_list: string | null }>;

    res.json({
      users: rows.map(r => ({
        id: r.id,
        fullName: r.full_name,
        email: r.email,
        roles: r.role_list ? r.role_list.split(',') : [],
      })),
    });
  });

  router.get('/users', requirePermission(db, 'manageUsersAndRoles', 'user'), (_req, res) => {
    const rows = db.prepare('SELECT id FROM users ORDER BY created_at DESC').all() as Array<{ id: string }>;
    const users = rows.map(r => loadUserById(db, r.id)).filter(Boolean);
    res.json({ users });
  });

  router.post('/users/:id/roles', requirePermission(db, 'manageUsersAndRoles', 'user_role'), (req: AuthenticatedRequest, res) => {
    const targetUserId = String(req.params.id);
    if (!req.authUser) {
      res.status(401).json({ error: 'احراز هویت الزامی است.' });
      return;
    }

    // Security rule: users MUST NOT modify their own roles
    if (targetUserId === req.authUser.id) {
      recordAuditLog(db, {
        actorUserId: req.authUser.id,
        actorEmail: req.authUser.email,
        actorRoles: req.authUser.roles,
        action: 'self_role_modification_blocked',
        resourceType: 'user_role',
        resourceId: targetUserId,
        outcome: 'denied',
        ipAddress: req.ip ?? null,
      });
      res.status(403).json({ error: 'تغییر نقش کاربری توسط خود کاربر مجاز نیست.' });
      return;
    }

    const parsed = roleMutationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'درخواست نامعتبر است.' });
      return;
    }

    const { roleSlug, action, scopeCenterId } = parsed.data;
    const isSuperAdmin = req.authUser.roles.includes('super_admin');

    // Only super_admin can grant or revoke super_admin / system_admin
    if ((roleSlug === 'super_admin' || roleSlug === 'system_admin') && !isSuperAdmin) {
      recordAuditLog(db, {
        actorUserId: req.authUser.id,
        actorEmail: req.authUser.email,
        actorRoles: req.authUser.roles,
        action: 'privilege_escalation_blocked',
        resourceType: 'user_role',
        resourceId: targetUserId,
        newValueSummary: roleSlug,
        outcome: 'denied',
        ipAddress: req.ip ?? null,
      });
      res.status(403).json({ error: 'فقط مدیر ارشد (super_admin) مجاز به تخصیص نقش‌های سیستمی است.' });
      return;
    }

    const targetUser = loadUserById(db, targetUserId);
    if (!targetUser) {
      res.status(404).json({ error: 'کاربر یافت نشد.' });
      return;
    }

    const now = new Date().toISOString();
    if (action === 'grant') {
      db.prepare(`
        INSERT OR IGNORE INTO user_roles (id, user_id, role_slug, scope_center_id, assigned_by, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run('ur-' + crypto.randomUUID(), targetUserId, roleSlug, scopeCenterId ?? null, req.authUser.id, now);
    } else {
      db.prepare(
        "DELETE FROM user_roles WHERE user_id = ? AND role_slug = ? AND COALESCE(scope_center_id, '') = COALESCE(?, '')"
      ).run(targetUserId, roleSlug, scopeCenterId ?? null);
    }

    createNotification(db, {
      userId: targetUserId,
      eventType: 'role_changed',
      title: 'تغییر در نقش‌ها و دسترسی‌های کاربری',
      message: `نقش «${roleSlug}» در حساب کاربری شما ${action === 'grant' ? 'افزوده' : 'لغو'} شد.`,
      targetType: 'user',
      targetId: targetUserId,
    });

    recordAuditLog(db, {
      actorUserId: req.authUser.id,
      actorEmail: req.authUser.email,
      actorRoles: req.authUser.roles,
      action: action === 'grant' ? 'grant_role' : 'revoke_role',
      resourceType: 'user_role',
      resourceId: targetUserId,
      oldValueSummary: targetUser.roles.join(', '),
      newValueSummary: `${action}:${roleSlug}`,
      outcome: 'success',
      ipAddress: req.ip ?? null,
    });

    const updatedUser = loadUserById(db, targetUserId);
    res.json({ user: updatedUser });
  });

  router.patch('/users/:id/status', requirePermission(db, 'manageUsersAndRoles', 'user'), (req: AuthenticatedRequest, res) => {
    const targetUserId = String(req.params.id);
    if (!req.authUser) {
      res.status(401).json({ error: 'احراز هویت الزامی است.' });
      return;
    }
    if (targetUserId === req.authUser.id) {
      res.status(403).json({ error: 'تغییر وضعیت حساب خودتان مجاز نیست.' });
      return;
    }

    const parsed = statusMutationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'وضعیت حساب نامعتبر است.' });
      return;
    }

    const existing = loadUserById(db, targetUserId);
    if (!existing) {
      res.status(404).json({ error: 'کاربر یافت نشد.' });
      return;
    }

    const now = new Date().toISOString();
    db.exec('BEGIN');
    try {
      db.prepare('UPDATE users SET status = ?, updated_at = ? WHERE id = ?').run(parsed.data.status, now, targetUserId);
      if (parsed.data.status === 'suspended') {
        db.prepare('UPDATE sessions SET revoked = 1 WHERE user_id = ?').run(targetUserId);
      }
      recordAuditLog(db, {
        actorUserId: req.authUser.id,
        actorEmail: req.authUser.email,
        actorRoles: req.authUser.roles,
        action: 'update_account_status',
        resourceType: 'user',
        resourceId: targetUserId,
        oldValueSummary: existing.status,
        newValueSummary: parsed.data.status,
        outcome: 'success',
        ipAddress: req.ip ?? null,
      });
      db.exec('COMMIT');
    } catch {
      db.exec('ROLLBACK');
      res.status(500).json({ error: 'خطا در بروزرسانی وضعیت حساب.' });
      return;
    }

    res.json({ user: loadUserById(db, targetUserId) });
  });

  router.get('/audit-logs', requirePermission(db, 'viewAuditLogs', 'audit_log'), (req, res) => {
    const limit = Math.min(Number(req.query.limit ?? 100) || 100, 300);
    const rows = db
      .prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?')
      .all(limit) as Array<{
        id: string;
        actor_user_id: string | null;
        actor_email: string;
        actor_roles_json: string;
        action: string;
        resource_type: string;
        resource_id: string;
        old_value_summary: string | null;
        new_value_summary: string | null;
        outcome: 'success' | 'denied' | 'error';
        ip_address: string | null;
        created_at: string;
      }>;

    res.json({
      logs: rows.map(r => ({
        id: r.id,
        actorUserId: r.actor_user_id,
        actorEmail: r.actor_email,
        actorRoles: JSON.parse(r.actor_roles_json) as SystemRole[],
        action: r.action,
        resourceType: r.resource_type,
        resourceId: r.resource_id,
        oldValue: r.old_value_summary,
        newValue: r.new_value_summary,
        outcome: r.outcome,
        ipAddress: r.ip_address,
        timestamp: r.created_at,
      })),
    });
  });

  return router;
}
