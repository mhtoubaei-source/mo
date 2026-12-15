import crypto from 'node:crypto';
import path from 'node:path';
import type { Request, Response, NextFunction } from 'express';
import type { EffectivePermissions, SystemRole } from '../src/types/auth.ts';

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

export function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  return EPHEMERAL_FALLBACK_SECRET;
}

export function sha256(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const keyBuf = Buffer.from(keyHex, 'hex');
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  } catch {
    return false;
  }
}

export function signDownloadToken(mediaId: string, userId: string, ttlSeconds = 300): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${mediaId}.${userId}.${exp}`;
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('hex');
  return Buffer.from(`${payload}.${sig}`, 'utf8').toString('base64url');
}

export function verifyDownloadToken(token: string): { mediaId: string; userId: string } | null {
  try {
    const decoded = Buffer.from(token, 'base64url').toString('utf8');
    const parts = decoded.split('.');
    if (parts.length !== 4) return null;
    const [mediaId, userId, expStr, sig] = parts;
    const exp = Number(expStr);
    if (!mediaId || !userId || !Number.isFinite(exp) || !sig) return null;
    if (Math.floor(Date.now() / 1000) > exp) return null;

    const expectedSig = crypto
      .createHmac('sha256', getSessionSecret())
      .update(`${mediaId}.${userId}.${expStr}`)
      .digest('hex');

    const sigBuf = Buffer.from(sig, 'hex');
    const expBuf = Buffer.from(expectedSig, 'hex');
    if (sigBuf.length !== expBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

    return { mediaId, userId };
  } catch {
    return null;
  }
}

export function computeEffectivePermissions(roles: SystemRole[]): EffectivePermissions {
  const isSuperAdmin = roles.includes('super_admin');
  const isSystemAdmin = isSuperAdmin || roles.includes('system_admin');
  const isContentManager = isSuperAdmin || roles.includes('content_manager');
  const isResearchAdmin = isSuperAdmin || roles.includes('research_admin');
  const isReviewer = roles.includes('reviewer');
  const isSupervisor = roles.includes('academic_supervisor');
  const isResearcher =
    isSuperAdmin ||
    isResearchAdmin ||
    isSupervisor ||
    roles.includes('researcher');

  return {
    manageIdentity: isContentManager,
    managePeople: isContentManager,
    manageSections: isContentManager,
    manageHomepage: isContentManager,
    manageMedia: isContentManager,
    manageMenus: isContentManager,
    manageAnnouncements: isContentManager,
    manageAppearance: isContentManager,
    manageSeo: isContentManager,
    publishContent: isContentManager,
    rollbackContent: isSuperAdmin,
    manageResearchCenters: isResearchAdmin,
    manageResearchWorkflow: isResearchAdmin,
    submitResearch: isResearcher,
    reviewSubmissions: isReviewer || isResearchAdmin,
    superviseSubmissions: isSupervisor || isResearchAdmin,
    manageUsersAndRoles: isSystemAdmin,
    viewAuditLogs: isSystemAdmin,
  };
}

export interface DetectedFileType {
  mimeType: string;
  extension: string;
}

export function validateUploadedFileBytes(buffer: Buffer, originalName: string): DetectedFileType | null {
  if (buffer.length === 0) return null;
  const ext = path.extname(originalName).toLowerCase();

  // Strictly forbid SVG, HTML, scripts, executables
  const forbiddenExts = new Set(['.svg', '.html', '.htm', '.js', '.mjs', '.ts', '.exe', '.sh', '.bat', '.php', '.jsp']);
  if (forbiddenExts.has(ext)) return null;

  // JPEG: FF D8 FF
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    if (ext === '.jpg' || ext === '.jpeg') {
      return { mimeType: 'image/jpeg', extension: '.jpg' };
    }
    return null;
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    if (ext === '.png') {
      return { mimeType: 'image/png', extension: '.png' };
    }
    return null;
  }

  // WEBP: RIFF....WEBP
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    if (ext === '.webp') {
      return { mimeType: 'image/webp', extension: '.webp' };
    }
    return null;
  }

  // PDF: %PDF-
  if (buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-') {
    if (ext === '.pdf') {
      return { mimeType: 'application/pdf', extension: '.pdf' };
    }
    return null;
  }

  return null;
}

export function resolveSafeStoragePath(baseDir: string, storageKey: string): string {
  const safeBase = path.resolve(baseDir);
  const sanitizedKey = path.basename(storageKey);
  const resolved = path.resolve(safeBase, sanitizedKey);
  if (!resolved.startsWith(safeBase + path.sep)) {
    throw new Error('Invalid storage path');
  }
  return resolved;
}

export function createRateLimiter(windowMs: number, maxRequests: number) {
  const buckets = new Map<string, { count: number; resetAt: number }>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const key = req.ip || 'unknown';
    const now = Date.now();
    const existing = buckets.get(key);

    if (!existing || existing.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    if (existing.count >= maxRequests) {
      res.status(429).json({
        error: 'تعداد درخواست‌های شما بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید.',
      });
      return;
    }

    existing.count += 1;
    next();
  };
}

export function securityHeadersMiddleware(req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' https://images.unsplash.com data: blob:",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
    ].join('; ')
  );
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
}
