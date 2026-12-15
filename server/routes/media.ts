import { Router } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import type { DatabaseSync } from 'node:sqlite';
import { requireAuth, requirePermission, type AuthenticatedRequest } from '../middleware.ts';
import {
  resolveSafeStoragePath,
  signDownloadToken,
  validateUploadedFileBytes,
  verifyDownloadToken,
} from '../security.ts';
import { recordAuditLog } from '../audit.ts';
import type { MediaAsset, MediaCategory } from '../../src/types/cms.ts';

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB

interface MediaRow {
  id: string;
  storage_key: string;
  original_name: string;
  display_name: string;
  category: MediaCategory;
  mime_type: string;
  byte_size: number;
  alt_text: string;
  is_private: number;
  uploader_id: string | null;
  created_at: string;
}

function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} بایت`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} کیلوبایت`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} مگابایت`;
}

export function createMediaRouter(db: DatabaseSync, storageRoot?: string): Router {
  const router = Router();
  const rootDir = storageRoot ?? process.env.MO_STORAGE_PATH ?? path.resolve(process.cwd(), 'storage');
  const publicDir = path.join(rootDir, 'public');
  const privateDir = path.join(rootDir, 'private');
  fs.mkdirSync(publicDir, { recursive: true });
  fs.mkdirSync(privateDir, { recursive: true });

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  });

  function mapMediaRow(r: MediaRow): MediaAsset {
    return {
      id: r.id,
      storageKey: r.storage_key,
      name: r.original_name,
      url: r.is_private ? `/api/media/private/${r.id}` : `/api/media/public/${r.id}`,
      category: r.category,
      displayName: r.display_name,
      fileSize: formatByteSize(r.byte_size),
      byteSize: r.byte_size,
      mimeType: r.mime_type,
      altText: r.alt_text,
      uploadedAt: r.created_at,
      uploaderId: r.uploader_id,
      isPrivate: Boolean(r.is_private),
    };
  }

  function canAccessPrivateMedia(user: NonNullable<AuthenticatedRequest['authUser']>, media: MediaRow): boolean {
    if (user.permissions.manageResearchWorkflow || user.roles.includes('super_admin')) {
      return true;
    }
    if (media.uploader_id === user.id) {
      return true;
    }
    // Check if media is attached to a submission where user is author, supervisor, or assigned reviewer
    const linked = db
      .prepare(`
        SELECT rs.author_user_id, rs.supervisor_user_id,
               EXISTS(
                 SELECT 1 FROM submission_assignments sa
                 WHERE sa.submission_id = rs.id AND sa.reviewer_user_id = ?
               ) as is_reviewer
        FROM research_submissions rs
        WHERE rs.manuscript_media_id = ?
      `)
      .get(user.id, media.id) as
      | { author_user_id: string; supervisor_user_id: string | null; is_reviewer: number }
      | undefined;

    if (linked) {
      return (
        linked.author_user_id === user.id ||
        linked.supervisor_user_id === user.id ||
        linked.is_reviewer === 1
      );
    }

    return false;
  }

  router.get('/', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.authUser) return;
    if (req.authUser.permissions.manageMedia) {
      const rows = db.prepare('SELECT * FROM media_assets ORDER BY created_at DESC').all() as unknown as MediaRow[];
      res.json({ assets: rows.map(mapMediaRow) });
      return;
    }

    const rows = db
      .prepare('SELECT * FROM media_assets WHERE is_private = 0 OR uploader_id = ? ORDER BY created_at DESC')
      .all(req.authUser.id) as unknown as MediaRow[];
    res.json({ assets: rows.map(mapMediaRow) });
  });

  router.post('/upload', requireAuth, (req: AuthenticatedRequest, res) => {
    upload.single('file')(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
          res.status(413).json({ error: 'حجم فایل بیش از سقف مجاز (۱۵ مگابایت) است.' });
          return;
        }
        res.status(400).json({ error: 'خطا در دریافت فایل بارگذاری‌شده.' });
        return;
      }

      if (!req.authUser) {
        res.status(401).json({ error: 'احراز هویت الزامی است.' });
        return;
      }

      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'هیچ فایلی انتخاب نشده است.' });
        return;
      }

      const category = (typeof req.body?.category === 'string' ? req.body.category : 'documents') as MediaCategory;
      const allowedCategories = new Set<MediaCategory>([
        'profiles',
        'logos',
        'centers',
        'articles',
        'headers',
        'documents',
        'manuscripts',
      ]);
      if (!allowedCategories.has(category)) {
        res.status(400).json({ error: 'دسته‌بندی فایل نامعتبر است.' });
        return;
      }

      // Researchers without CMS media permission can only upload private manuscripts/documents
      const requestedPrivate = req.body?.isPrivate === 'true' || req.body?.isPrivate === true || category === 'manuscripts' || category === 'documents';
      if (!requestedPrivate && !req.authUser.permissions.manageMedia) {
        res.status(403).json({ error: 'بارگذاری در فضای عمومی سایت فقط برای مدیران رسانه مجاز است.' });
        return;
      }

      const detected = validateUploadedFileBytes(file.buffer, file.originalname);
      if (!detected) {
        recordAuditLog(db, {
          actorUserId: req.authUser.id,
          actorEmail: req.authUser.email,
          actorRoles: req.authUser.roles,
          action: 'upload_rejected_invalid_type',
          resourceType: 'media_asset',
          resourceId: file.originalname,
          outcome: 'denied',
          ipAddress: req.ip ?? null,
        });
        res.status(400).json({
          error: 'فرمت فایل مجاز نیست یا با محتوای باینری واقعی فایل مطابقت ندارد (فقط JPG, PNG, WEBP, PDF مجاز است).',
        });
        return;
      }

      // Enforce 5MB max for images
      if (detected.mimeType.startsWith('image/') && file.size > 5 * 1024 * 1024) {
        res.status(413).json({ error: 'حداکثر حجم مجاز تصاویر ۵ مگابایت است.' });
        return;
      }

      const mediaId = 'med-' + crypto.randomUUID();
      const storageKey = `${crypto.randomUUID()}${detected.extension}`;
      const baseDir = requestedPrivate ? privateDir : publicDir;

      try {
        const targetPath = resolveSafeStoragePath(baseDir, storageKey);
        fs.writeFileSync(targetPath, file.buffer);
      } catch {
        res.status(500).json({ error: 'خطا در ذخیره‌سازی امن فایل.' });
        return;
      }

      const displayName =
        typeof req.body?.displayName === 'string' && req.body.displayName.trim()
          ? req.body.displayName.trim().slice(0, 150)
          : path.basename(file.originalname).slice(0, 150);
      const altText =
        typeof req.body?.altText === 'string' ? req.body.altText.trim().slice(0, 300) : displayName;
      const now = new Date().toISOString();

      db.prepare(`
        INSERT INTO media_assets (
          id, storage_key, original_name, display_name, category, mime_type,
          byte_size, alt_text, is_private, uploader_id, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        mediaId,
        storageKey,
        path.basename(file.originalname),
        displayName,
        category,
        detected.mimeType,
        file.size,
        altText,
        requestedPrivate ? 1 : 0,
        req.authUser.id,
        now
      );

      recordAuditLog(db, {
        actorUserId: req.authUser.id,
        actorEmail: req.authUser.email,
        actorRoles: req.authUser.roles,
        action: 'upload_media',
        resourceType: 'media_asset',
        resourceId: mediaId,
        newValueSummary: `${displayName} (${detected.mimeType}, private=${requestedPrivate})`,
        outcome: 'success',
        ipAddress: req.ip ?? null,
      });

      const created = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(mediaId) as unknown as MediaRow;
      res.status(201).json({ asset: mapMediaRow(created) });
    });
  });

  // Public media download (ONLY non-private assets)
  router.get('/public/:id', (req, res) => {
    const id = String(req.params.id);
    const row = db.prepare('SELECT * FROM media_assets WHERE id = ? AND is_private = 0').get(id) as MediaRow | undefined;
    if (!row) {
      res.status(404).json({ error: 'فایل عمومی یافت نشد.' });
      return;
    }

    try {
      const filePath = resolveSafeStoragePath(publicDir, row.storage_key);
      if (!fs.existsSync(filePath)) {
        res.status(404).json({ error: 'فایل در فضای ذخیره‌سازی یافت نشد.' });
        return;
      }
      res.setHeader('Content-Type', row.mime_type);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', "default-src 'none'");
      res.sendFile(filePath);
    } catch {
      res.status(400).json({ error: 'مسیر نامعتبر' });
    }
  });

  // Issue short-lived signed URL for authorized private downloads
  router.post('/private/:id/signed-url', requireAuth, (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id);
    if (!req.authUser) return;
    const row = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(id) as MediaRow | undefined;
    if (!row) {
      res.status(404).json({ error: 'فایل یافت نشد.' });
      return;
    }
    if (row.is_private && !canAccessPrivateMedia(req.authUser, row)) {
      recordAuditLog(db, {
        actorUserId: req.authUser.id,
        actorEmail: req.authUser.email,
        actorRoles: req.authUser.roles,
        action: 'private_media_access_denied',
        resourceType: 'media_asset',
        resourceId: id,
        outcome: 'denied',
        ipAddress: req.ip ?? null,
      });
      res.status(403).json({ error: 'شما مجوز دانلود این فایل محرمانه را ندارید.' });
      return;
    }

    const token = signDownloadToken(row.id, req.authUser.id, 300);
    res.json({ url: `/api/media/signed/${token}`, expiresInSeconds: 300 });
  });

  // Direct private download with Authorization Bearer
  router.get('/private/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id);
    if (!req.authUser) return;
    const row = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(id) as MediaRow | undefined;
    if (!row) {
      res.status(404).json({ error: 'فایل یافت نشد.' });
      return;
    }
    if (row.is_private && !canAccessPrivateMedia(req.authUser, row)) {
      res.status(403).json({ error: 'دسترسی به فایل محرمانه مجاز نیست.' });
      return;
    }

    const baseDir = row.is_private ? privateDir : publicDir;
    const filePath = resolveSafeStoragePath(baseDir, row.storage_key);
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'فایل یافت نشد.' });
      return;
    }

    res.setHeader('Content-Type', row.mime_type);
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(row.original_name)}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(filePath);
  });

  // Short-lived signed token download
  router.get('/signed/:token', (req, res) => {
    const verified = verifyDownloadToken(String(req.params.token));
    if (!verified) {
      res.status(403).json({ error: 'لینک دانلود نامعتبر یا منقضی شده است.' });
      return;
    }
    const row = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(verified.mediaId) as MediaRow | undefined;
    if (!row) {
      res.status(404).json({ error: 'فایل یافت نشد.' });
      return;
    }
    const baseDir = row.is_private ? privateDir : publicDir;
    const filePath = resolveSafeStoragePath(baseDir, row.storage_key);
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'فایل یافت نشد.' });
      return;
    }

    res.setHeader('Content-Type', row.mime_type);
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(row.original_name)}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(filePath);
  });

  router.delete('/:id', requirePermission(db, 'manageMedia', 'media_asset'), (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id);
    if (!req.authUser) return;
    const row = db.prepare('SELECT * FROM media_assets WHERE id = ?').get(id) as MediaRow | undefined;
    if (!row) {
      res.status(404).json({ error: 'فایل یافت نشد.' });
      return;
    }

    // Prevent deleting files actively referenced by submissions or announcements
    const usedBySub = (db.prepare('SELECT COUNT(*) as cnt FROM research_submissions WHERE manuscript_media_id = ?').get(id) as { cnt: number }).cnt;
    const usedByAnn = (db.prepare('SELECT COUNT(*) as cnt FROM announcements WHERE attachment_media_id = ?').get(id) as { cnt: number }).cnt;
    if (usedBySub > 0 || usedByAnn > 0) {
      res.status(409).json({ error: 'این فایل در پرونده پژوهشی یا اطلاعیه در حال استفاده است و قابل حذف نیست.' });
      return;
    }

    const baseDir = row.is_private ? privateDir : publicDir;
    try {
      const filePath = resolveSafeStoragePath(baseDir, row.storage_key);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch {
      // Ignore missing physical file during cleanup
    }

    db.prepare('DELETE FROM media_assets WHERE id = ?').run(id);
    recordAuditLog(db, {
      actorUserId: req.authUser.id,
      actorEmail: req.authUser.email,
      actorRoles: req.authUser.roles,
      action: 'delete_media',
      resourceType: 'media_asset',
      resourceId: id,
      oldValueSummary: row.display_name,
      outcome: 'success',
      ipAddress: req.ip ?? null,
    });
    res.json({ ok: true });
  });

  return router;
}
