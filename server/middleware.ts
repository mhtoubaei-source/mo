import type { Request, Response, NextFunction } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import type { AuthUser, EffectivePermissions, SystemRole, UserRoleAssignment } from '../src/types/auth.ts';
import { computeEffectivePermissions, sha256 } from './security.ts';
import { recordAuditLog } from './audit.ts';

export interface AuthenticatedRequest extends Request {
  authUser?: AuthUser;
  sessionId?: string;
}

interface UserRow {
  id: string;
  email: string;
  full_name: string;
  status: 'active' | 'pending_verification' | 'suspended';
  email_verified: number;
  mfa_enabled: number;
  created_at: string;
}

interface RoleRow {
  id: string;
  role_slug: SystemRole;
  scope_center_id: string | null;
  assigned_by: string | null;
  created_at: string;
}

export function loadUserById(db: DatabaseSync, userId: string): AuthUser | null {
  const user = db
    .prepare('SELECT id, email, full_name, status, email_verified, mfa_enabled, created_at FROM users WHERE id = ?')
    .get(userId) as UserRow | undefined;

  if (!user) return null;

  const roleRows = db
    .prepare('SELECT id, role_slug, scope_center_id, assigned_by, created_at FROM user_roles WHERE user_id = ?')
    .all(userId) as unknown as RoleRow[];

  const roleAssignments: UserRoleAssignment[] = roleRows.map(r => ({
    id: r.id,
    roleSlug: r.role_slug,
    scopeCenterId: r.scope_center_id,
    assignedBy: r.assigned_by,
    createdAt: r.created_at,
  }));

  const roles = Array.from(new Set(roleRows.map(r => r.role_slug)));
  const permissions = computeEffectivePermissions(roles);

  return {
    id: user.id,
    email: user.email,
    fullName: user.full_name,
    status: user.status,
    emailVerified: Boolean(user.email_verified),
    mfaEnabled: Boolean(user.mfa_enabled),
    roles,
    roleAssignments,
    permissions,
    createdAt: user.created_at,
  };
}

export function attachAuthSession(db: DatabaseSync) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      next();
      return;
    }

    const token = header.slice(7).trim();
    if (!token || token.length < 16) {
      next();
      return;
    }

    const tokenHash = sha256(token);
    const now = new Date().toISOString();
    const sessionRow = db
      .prepare('SELECT id, user_id, expires_at, revoked FROM sessions WHERE token_hash = ?')
      .get(tokenHash) as { id: string; user_id: string; expires_at: string; revoked: number } | undefined;

    if (!sessionRow || sessionRow.revoked === 1 || sessionRow.expires_at <= now) {
      next();
      return;
    }

    const authUser = loadUserById(db, sessionRow.user_id);
    if (!authUser || authUser.status !== 'active') {
      next();
      return;
    }

    req.authUser = authUser;
    req.sessionId = sessionRow.id;
    next();
  };
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({ error: 'احراز هویت الزامی است. لطفاً وارد حساب کاربری خود شوید.' });
    return;
  }
  next();
}

export function requirePermission(
  db: DatabaseSync,
  permissionKey: keyof EffectivePermissions,
  resourceType: string
) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      res.status(401).json({ error: 'احراز هویت الزامی است.' });
      return;
    }

    if (!req.authUser.permissions[permissionKey]) {
      recordAuditLog(db, {
        actorUserId: req.authUser.id,
        actorEmail: req.authUser.email,
        actorRoles: req.authUser.roles,
        action: `denied:${permissionKey}`,
        resourceType,
        resourceId: req.params.id ?? 'collection',
        outcome: 'denied',
        ipAddress: req.ip ?? null,
      });
      res.status(403).json({ error: 'شما مجوز دسترسی به این عملیات را ندارید.' });
      return;
    }

    next();
  };
}
