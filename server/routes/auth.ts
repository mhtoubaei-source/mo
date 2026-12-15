import { Router } from 'express';
import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import {
  bootstrapAdminSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '../../src/lib/validation.ts';
import { createRateLimiter, hashPassword, sha256, verifyPassword } from '../security.ts';
import { createNotification, recordAuditLog } from '../audit.ts';
import { loadUserById, requireAuth, type AuthenticatedRequest } from '../middleware.ts';

const SESSION_TTL_HOURS = 8;

export function createAuthRouter(db: DatabaseSync): Router {
  const router = Router();
  const authRateLimit = createRateLimiter(15 * 60 * 1000, 20);

  function createSessionForUser(userId: string, req: AuthenticatedRequest): { token: string; expiresAt: string } {
    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = sha256(token);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + SESSION_TTL_HOURS * 60 * 60 * 1000).toISOString();

    db.prepare(`
      INSERT INTO sessions (id, user_id, token_hash, expires_at, revoked, user_agent, ip_address, created_at)
      VALUES (?, ?, ?, ?, 0, ?, ?, ?)
    `).run(
      'sess-' + crypto.randomUUID(),
      userId,
      tokenHash,
      expiresAt,
      req.headers['user-agent']?.slice(0, 250) ?? null,
      req.ip ?? null,
      now.toISOString()
    );

    return { token, expiresAt };
  }

  router.get('/bootstrap-status', (_req, res) => {
    const row = db
      .prepare("SELECT COUNT(*) as cnt FROM user_roles WHERE role_slug = 'super_admin'")
      .get() as { cnt: number };
    const hasEnvPasscode = Boolean(process.env.ADMIN_BOOTSTRAP_PASSCODE?.trim());
    res.json({
      requiresBootstrap: row.cnt === 0,
      hasEnvPasscode,
    });
  });

  router.post('/bootstrap-admin', authRateLimit, (req: AuthenticatedRequest, res) => {
    const parsed = bootstrapAdminSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'اطلاعات نامعتبر است.' });
      return;
    }

    const envPasscode = process.env.ADMIN_BOOTSTRAP_PASSCODE?.trim();
    if (envPasscode && parsed.data.passcode !== envPasscode) {
      res.status(403).json({ error: 'کد مجوز راه‌اندازی اولیه نادرست است.' });
      return;
    }

    const existingAdmin = db
      .prepare("SELECT COUNT(*) as cnt FROM user_roles WHERE role_slug = 'super_admin'")
      .get() as { cnt: number };

    if (existingAdmin.cnt > 0) {
      res.status(403).json({ error: 'مدیر ارشد سامانه قبلاً راه‌اندازی شده است و این مسیر بسته شده است.' });
      return;
    }

    const emailExists = db.prepare('SELECT id FROM users WHERE email = ?').get(parsed.data.email);
    if (emailExists) {
      res.status(409).json({ error: 'این ایمیل قبلاً ثبت شده است.' });
      return;
    }

    const userId = 'usr-' + crypto.randomUUID();
    const now = new Date().toISOString();
    const pwdHash = hashPassword(parsed.data.password);

    db.exec('BEGIN');
    try {
      db.prepare(`
        INSERT INTO users (id, email, password_hash, full_name, status, email_verified, mfa_enabled, created_at, updated_at)
        VALUES (?, ?, ?, ?, 'active', 1, 0, ?, ?)
      `).run(userId, parsed.data.email, pwdHash, parsed.data.fullName, now, now);

      db.prepare(`
        INSERT INTO user_roles (id, user_id, role_slug, scope_center_id, assigned_by, created_at)
        VALUES (?, ?, 'super_admin', NULL, ?, ?)
      `).run('ur-' + crypto.randomUUID(), userId, userId, now);

      recordAuditLog(db, {
        actorUserId: userId,
        actorEmail: parsed.data.email,
        actorRoles: ['super_admin'],
        action: 'bootstrap_super_admin',
        resourceType: 'user',
        resourceId: userId,
        newValueSummary: 'Initial super_admin account claimed',
        outcome: 'success',
        ipAddress: req.ip ?? null,
      });

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      console.error('Bootstrap error:', err);
      res.status(500).json({ error: 'خطا در راه‌اندازی حساب مدیر ارشد.' });
      return;
    }

    const session = createSessionForUser(userId, req);
    const user = loadUserById(db, userId);
    res.status(201).json({ ...session, user });
  });

  router.post('/register', authRateLimit, (req: AuthenticatedRequest, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'اطلاعات ثبت‌نام نامعتبر است.' });
      return;
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(parsed.data.email);
    if (existing) {
      // Avoid explicit account enumeration details while still safely informing user
      res.status(409).json({ error: 'امکان ثبت‌نام با این مشخصات وجود ندارد. در صورت داشتن حساب کاربری وارد شوید.' });
      return;
    }

    const userId = 'usr-' + crypto.randomUUID();
    const now = new Date().toISOString();
    const pwdHash = hashPassword(parsed.data.password);
    const verifyToken = crypto.randomBytes(24).toString('hex');
    const verifyExpires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    db.exec('BEGIN');
    try {
      db.prepare(`
        INSERT INTO users (id, email, password_hash, full_name, status, email_verified, mfa_enabled, created_at, updated_at)
        VALUES (?, ?, ?, ?, 'active', 0, 0, ?, ?)
      `).run(userId, parsed.data.email, pwdHash, parsed.data.fullName, now, now);

      // Least-privilege self-registration: ALWAYS assign only 'researcher'
      db.prepare(`
        INSERT INTO user_roles (id, user_id, role_slug, scope_center_id, assigned_by, created_at)
        VALUES (?, ?, 'researcher', NULL, NULL, ?)
      `).run('ur-' + crypto.randomUUID(), userId, now);

      db.prepare(`
        INSERT INTO email_verifications (id, user_id, token_hash, expires_at, used, created_at)
        VALUES (?, ?, ?, ?, 0, ?)
      `).run('ev-' + crypto.randomUUID(), userId, sha256(verifyToken), verifyExpires, now);

      createNotification(db, {
        userId,
        eventType: 'registration',
        title: 'خوش‌آمدگویی و تأیید ایمیل',
        message: 'حساب پژوهشگر شما ایجاد شد. لطفاً ایمیل خود را برای دسترسی کامل تأیید کنید.',
        targetType: 'user',
        targetId: userId,
      });

      recordAuditLog(db, {
        actorUserId: userId,
        actorEmail: parsed.data.email,
        actorRoles: ['researcher'],
        action: 'register',
        resourceType: 'user',
        resourceId: userId,
        outcome: 'success',
        ipAddress: req.ip ?? null,
      });

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      console.error('Register error:', err);
      res.status(500).json({ error: 'خطا در ثبت‌نام حساب کاربری.' });
      return;
    }

    const session = createSessionForUser(userId, req);
    const user = loadUserById(db, userId);
    res.status(201).json({
      ...session,
      user,
      emailVerificationRequired: true,
    });
  });

  router.post('/verify-email', (req, res) => {
    const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    if (!token) {
      res.status(400).json({ error: 'توکن تأیید الزامی است.' });
      return;
    }
    const now = new Date().toISOString();
    const row = db
      .prepare('SELECT id, user_id, expires_at, used FROM email_verifications WHERE token_hash = ?')
      .get(sha256(token)) as { id: string; user_id: string; expires_at: string; used: number } | undefined;

    if (!row || row.used === 1 || row.expires_at <= now) {
      res.status(400).json({ error: 'توکن تأیید ایمیل نامعتبر یا منقضی شده است.' });
      return;
    }

    db.exec('BEGIN');
    try {
      db.prepare('UPDATE email_verifications SET used = 1 WHERE id = ?').run(row.id);
      db.prepare('UPDATE users SET email_verified = 1, updated_at = ? WHERE id = ?').run(now, row.user_id);
      db.exec('COMMIT');
    } catch {
      db.exec('ROLLBACK');
      res.status(500).json({ error: 'خطا در تأیید ایمیل.' });
      return;
    }

    res.json({ verified: true });
  });

  router.post('/login', authRateLimit, (req: AuthenticatedRequest, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'اطلاعات ورود نامعتبر است.' });
      return;
    }

    const userRow = db
      .prepare('SELECT id, email, password_hash, status, failed_login_attempts, locked_until FROM users WHERE email = ?')
      .get(parsed.data.email) as
      | {
          id: string;
          email: string;
          password_hash: string;
          status: string;
          failed_login_attempts: number;
          locked_until: string | null;
        }
      | undefined;

    const now = new Date();
    const nowIso = now.toISOString();

    if (!userRow) {
      recordAuditLog(db, {
        actorUserId: null,
        actorEmail: parsed.data.email,
        actorRoles: [],
        action: 'login_failed',
        resourceType: 'auth',
        resourceId: 'session',
        outcome: 'denied',
        ipAddress: req.ip ?? null,
      });
      res.status(401).json({ error: 'ایمیل یا رمز عبور نادرست است.' });
      return;
    }

    if (userRow.locked_until && userRow.locked_until > nowIso) {
      res.status(429).json({ error: 'حساب کاربری به دلیل تلاش‌های ناموفق موقتاً قفل شده است. لطفاً ۱۵ دقیقه بعد تلاش کنید.' });
      return;
    }

    if (userRow.status !== 'active') {
      res.status(403).json({ error: 'حساب کاربری غیرفعال یا مسدود است.' });
      return;
    }

    const valid = verifyPassword(parsed.data.password, userRow.password_hash);
    if (!valid) {
      const nextAttempts = userRow.failed_login_attempts + 1;
      const lockUntil = nextAttempts >= 5 ? new Date(now.getTime() + 15 * 60 * 1000).toISOString() : null;
      db.prepare('UPDATE users SET failed_login_attempts = ?, locked_until = ?, updated_at = ? WHERE id = ?').run(
        nextAttempts,
        lockUntil,
        nowIso,
        userRow.id
      );
      recordAuditLog(db, {
        actorUserId: userRow.id,
        actorEmail: userRow.email,
        actorRoles: [],
        action: 'login_failed',
        resourceType: 'auth',
        resourceId: userRow.id,
        outcome: 'denied',
        ipAddress: req.ip ?? null,
      });
      res.status(401).json({ error: 'ایمیل یا رمز عبور نادرست است.' });
      return;
    }

    db.prepare('UPDATE users SET failed_login_attempts = 0, locked_until = NULL, updated_at = ? WHERE id = ?').run(
      nowIso,
      userRow.id
    );

    const session = createSessionForUser(userRow.id, req);
    const user = loadUserById(db, userRow.id);

    recordAuditLog(db, {
      actorUserId: userRow.id,
      actorEmail: userRow.email,
      actorRoles: user?.roles ?? [],
      action: 'login_success',
      resourceType: 'auth',
      resourceId: userRow.id,
      outcome: 'success',
      ipAddress: req.ip ?? null,
    });

    res.json({ ...session, user });
  });

  router.post('/logout', requireAuth, (req: AuthenticatedRequest, res) => {
    if (req.sessionId) {
      db.prepare('UPDATE sessions SET revoked = 1 WHERE id = ?').run(req.sessionId);
    }
    if (req.authUser) {
      recordAuditLog(db, {
        actorUserId: req.authUser.id,
        actorEmail: req.authUser.email,
        actorRoles: req.authUser.roles,
        action: 'logout',
        resourceType: 'auth',
        resourceId: req.authUser.id,
        outcome: 'success',
        ipAddress: req.ip ?? null,
      });
    }
    res.json({ ok: true });
  });

  router.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.authUser });
  });

  router.post('/change-password', requireAuth, (req: AuthenticatedRequest, res) => {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success || !req.authUser) {
      res.status(400).json({ error: parsed.success ? 'نامعتبر' : parsed.error.issues[0]?.message });
      return;
    }

    const row = db
      .prepare('SELECT password_hash FROM users WHERE id = ?')
      .get(req.authUser.id) as { password_hash: string } | undefined;

    if (!row || !verifyPassword(parsed.data.currentPassword, row.password_hash)) {
      res.status(401).json({ error: 'رمز عبور فعلی نادرست است.' });
      return;
    }

    const newHash = hashPassword(parsed.data.newPassword);
    const now = new Date().toISOString();

    db.exec('BEGIN');
    try {
      db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(newHash, now, req.authUser.id);
      // Revoke all other sessions on password change
      if (req.sessionId) {
        db.prepare('UPDATE sessions SET revoked = 1 WHERE user_id = ? AND id != ?').run(req.authUser.id, req.sessionId);
      }
      recordAuditLog(db, {
        actorUserId: req.authUser.id,
        actorEmail: req.authUser.email,
        actorRoles: req.authUser.roles,
        action: 'change_password',
        resourceType: 'auth',
        resourceId: req.authUser.id,
        outcome: 'success',
        ipAddress: req.ip ?? null,
      });
      db.exec('COMMIT');
    } catch {
      db.exec('ROLLBACK');
      res.status(500).json({ error: 'خطا در تغییر رمز عبور.' });
      return;
    }

    res.json({ ok: true });
  });

  router.post('/forgot-password', authRateLimit, (req, res) => {
    const parsed = forgotPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'ایمیل معتبر نیست.' });
      return;
    }

    // Never reveal whether email exists
    const userRow = db
      .prepare('SELECT id FROM users WHERE email = ?')
      .get(parsed.data.email) as { id: string } | undefined;

    if (userRow) {
      const resetToken = crypto.randomBytes(24).toString('hex');
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 60 * 60 * 1000).toISOString();
      db.prepare(`
        INSERT INTO password_resets (id, user_id, token_hash, expires_at, used, created_at)
        VALUES (?, ?, ?, ?, 0, ?)
      `).run('pr-' + crypto.randomUUID(), userRow.id, sha256(resetToken), expiresAt, now.toISOString());

      // Note: Email delivery requires SMTP/email provider config; token is never exposed in HTTP response.
    }

    res.json({
      message: 'در صورت وجود حساب کاربری با این ایمیل، دستورالعمل بازیابی رمز عبور ارسال خواهد شد.',
    });
  });

  router.post('/reset-password', authRateLimit, (req, res) => {
    const parsed = resetPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'اطلاعات بازیابی نامعتبر است.' });
      return;
    }

    const now = new Date().toISOString();
    const resetRow = db
      .prepare('SELECT id, user_id, expires_at, used FROM password_resets WHERE token_hash = ?')
      .get(sha256(parsed.data.token)) as
      | { id: string; user_id: string; expires_at: string; used: number }
      | undefined;

    if (!resetRow || resetRow.used === 1 || resetRow.expires_at <= now) {
      res.status(400).json({ error: 'توکن بازیابی نامعتبر یا منقضی شده است.' });
      return;
    }

    const newHash = hashPassword(parsed.data.newPassword);
    db.exec('BEGIN');
    try {
      db.prepare('UPDATE password_resets SET used = 1 WHERE id = ?').run(resetRow.id);
      db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(newHash, now, resetRow.user_id);
      db.prepare('UPDATE sessions SET revoked = 1 WHERE user_id = ?').run(resetRow.user_id);
      recordAuditLog(db, {
        actorUserId: resetRow.user_id,
        actorEmail: 'password-reset',
        actorRoles: [],
        action: 'reset_password',
        resourceType: 'auth',
        resourceId: resetRow.user_id,
        outcome: 'success',
        ipAddress: req.ip ?? null,
      });
      db.exec('COMMIT');
    } catch {
      db.exec('ROLLBACK');
      res.status(500).json({ error: 'خطا در بازیابی رمز عبور.' });
      return;
    }

    res.json({ ok: true });
  });

  return router;
}
