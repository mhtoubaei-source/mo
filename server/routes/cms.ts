import { Router } from 'express';
import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { z } from 'zod';
import {
  announcementSchema,
  appearanceSchema,
  homepageSchema,
  identitySchema,
  menuSchema,
  personSchema,
  siteSectionPatchSchema,
} from '../../src/lib/validation.ts';
import type {
  Announcement,
  AppearanceSettings,
  CustomLabels,
  HomepageConfig,
  InstitutionalIdentity,
  MenuItem,
  PersonCategory,
  PersonProfile,
  ResearchCenter,
  SiteSection,
  VersionSnapshot,
} from '../../src/types/cms.ts';
import { requireAuth, requirePermission, type AuthenticatedRequest } from '../middleware.ts';
import { recordAuditLog } from '../audit.ts';

interface PeopleRow {
  id: string;
  user_id: string | null;
  full_name: string;
  avatar_url: string;
  academic_title: string;
  organizational_role: string;
  specialty: string;
  research_interests_json: string;
  short_bio: string;
  cv_summary: string;
  public_email: string;
  show_email: number;
  academic_page_url: string;
  category: PersonCategory;
  is_active: number;
  display_order: number;
}

interface SectionRow {
  id: string;
  key: string;
  name: string;
  is_enabled: number;
  title: string;
  subtitle: string;
  description: string;
  image_url: string;
  display_order: number;
  item_count: number;
  read_more_link: string;
  text_content: string;
  target_audience: 'all' | 'researchers' | 'students' | 'guests';
}

interface MenuRow {
  id: string;
  title: string;
  path: string;
  is_enabled: number;
  display_order: number;
  parent_id: string | null;
  is_external: number;
  target_group: 'public' | 'user_panel' | 'both';
}

interface AnnouncementRow {
  id: string;
  type: 'announcement' | 'call';
  title: string;
  content: string;
  image_url: string;
  attachment_media_id: string | null;
  start_date: string;
  end_date: string;
  status: 'draft' | 'published' | 'scheduled' | 'archived';
  is_active_call: number;
}

interface SnapshotRow {
  id: string;
  version_number: number;
  author_id: string | null;
  author_name: string;
  changes_summary: string;
  payload_json: string;
  status: 'draft' | 'published' | 'archived';
  created_at: string;
  published_at: string | null;
}

function readWorkingCmsState(db: DatabaseSync) {
  const identityRow = db.prepare('SELECT data_json FROM cms_identity WHERE id = 1').get() as { data_json: string };
  const homepageRow = db.prepare('SELECT data_json FROM homepage_config WHERE id = 1').get() as { data_json: string };
  const appearanceRow = db.prepare('SELECT data_json FROM appearance_settings WHERE id = 1').get() as { data_json: string };

  const sectionsRows = db.prepare('SELECT * FROM site_sections ORDER BY display_order ASC').all() as unknown as SectionRow[];
  const menuRows = db.prepare('SELECT * FROM menus ORDER BY display_order ASC').all() as unknown as MenuRow[];
  const labelRows = db.prepare('SELECT label_key, label_value FROM custom_labels').all() as Array<{ label_key: string; label_value: string }>;

  const sections: SiteSection[] = sectionsRows.map(s => ({
    id: s.id,
    key: s.key,
    name: s.name,
    isEnabled: Boolean(s.is_enabled),
    title: s.title,
    subtitle: s.subtitle,
    description: s.description,
    imageUrl: s.image_url,
    displayOrder: s.display_order,
    itemCount: s.item_count,
    readMoreLink: s.read_more_link,
    textContent: s.text_content,
    targetAudience: s.target_audience,
  }));

  const menus: MenuItem[] = menuRows.map(m => ({
    id: m.id,
    title: m.title,
    path: m.path,
    isEnabled: Boolean(m.is_enabled),
    displayOrder: m.display_order,
    parentId: m.parent_id,
    isExternal: Boolean(m.is_external),
    targetGroup: m.target_group,
  }));

  const customLabels: CustomLabels = {};
  for (const r of labelRows) {
    customLabels[r.label_key] = r.label_value;
  }

  return {
    identity: JSON.parse(identityRow.data_json) as InstitutionalIdentity,
    homepage: JSON.parse(homepageRow.data_json) as HomepageConfig,
    appearance: JSON.parse(appearanceRow.data_json) as AppearanceSettings,
    sections,
    menus,
    customLabels,
  };
}

function readPeople(db: DatabaseSync, onlyActivePublic: boolean): PersonProfile[] {
  const query = onlyActivePublic
    ? 'SELECT * FROM people_profiles WHERE is_active = 1 ORDER BY display_order ASC'
    : 'SELECT * FROM people_profiles ORDER BY display_order ASC';
  const rows = db.prepare(query).all() as unknown as PeopleRow[];
  const links = db.prepare('SELECT person_id, center_id FROM person_research_centers').all() as Array<{
    person_id: string;
    center_id: string;
  }>;

  return rows.map(p => ({
    id: p.id,
    userId: p.user_id,
    fullName: p.full_name,
    avatarUrl: p.avatar_url,
    academicTitle: p.academic_title,
    organizationalRole: p.organizational_role,
    specialty: p.specialty,
    researchInterests: JSON.parse(p.research_interests_json) as string[],
    shortBio: p.short_bio,
    cvSummary: p.cv_summary,
    email: onlyActivePublic && !p.show_email ? '' : p.public_email,
    showEmail: Boolean(p.show_email),
    academicPageUrl: p.academic_page_url,
    researchCenterIds: links.filter(l => l.person_id === p.id).map(l => l.center_id),
    category: p.category,
    isActive: Boolean(p.is_active),
    displayOrder: p.display_order,
  }));
}

function readResearchCenters(db: DatabaseSync): ResearchCenter[] {
  const rows = db.prepare('SELECT * FROM research_centers WHERE is_active = 1 ORDER BY created_at ASC').all() as Array<{
    id: string;
    code: string;
    title: string;
    description: string;
    image_url: string;
    lead_person_id: string | null;
    is_active: number;
  }>;
  return rows.map(r => {
    const cnt = (db.prepare('SELECT COUNT(*) as cnt FROM person_research_centers WHERE center_id = ?').get(r.id) as { cnt: number }).cnt;
    return {
      id: r.id,
      code: r.code,
      title: r.title,
      description: r.description,
      imageUrl: r.image_url,
      leadId: r.lead_person_id,
      membersCount: cnt,
      isActive: Boolean(r.is_active),
    };
  });
}

function readAnnouncements(db: DatabaseSync, onlyPublished: boolean): Announcement[] {
  const query = onlyPublished
    ? "SELECT * FROM announcements WHERE status = 'published' ORDER BY created_at DESC"
    : 'SELECT * FROM announcements ORDER BY created_at DESC';
  const rows = db.prepare(query).all() as unknown as AnnouncementRow[];
  return rows.map(a => ({
    id: a.id,
    type: a.type,
    title: a.title,
    content: a.content,
    imageUrl: a.image_url,
    attachmentMediaId: a.attachment_media_id,
    attachmentUrl: a.attachment_media_id ? `/api/media/public/${a.attachment_media_id}` : undefined,
    startDate: a.start_date,
    endDate: a.end_date,
    status: a.status,
    isActiveCall: Boolean(a.is_active_call),
  }));
}

export function createCmsRouter(db: DatabaseSync): Router {
  const router = Router();

  // Public endpoint: strictly serves published snapshot + active public records (no private emails or drafts)
  router.get('/public/site', (_req, res) => {
    const publishedSnap = db
      .prepare("SELECT * FROM cms_snapshots WHERE status = 'published' ORDER BY version_number DESC LIMIT 1")
      .get() as SnapshotRow | undefined;

    const working = readWorkingCmsState(db);
    let snapshotPayload: {
      identity: InstitutionalIdentity;
      sections: SiteSection[];
      homepage: HomepageConfig;
      menus: MenuItem[];
      appearance: AppearanceSettings;
    } | null = null;

    if (publishedSnap) {
      snapshotPayload = JSON.parse(publishedSnap.payload_json);
    }

    const identity = snapshotPayload?.identity ?? working.identity;
    const sections = (snapshotPayload?.sections ?? working.sections).filter(s => s.isEnabled);
    const homepage = snapshotPayload?.homepage ?? working.homepage;
    const menus = (snapshotPayload?.menus ?? working.menus).filter(m => m.isEnabled);
    const appearance = snapshotPayload?.appearance ?? working.appearance;

    res.json({
      identity,
      people: readPeople(db, true),
      researchCenters: readResearchCenters(db),
      sections,
      homepage,
      menus,
      announcements: readAnnouncements(db, true),
      appearance,
      customLabels: working.customLabels,
      activePublishedVersion: publishedSnap?.version_number ?? null,
    });
  });

  // CMS Workspace endpoint (authenticated CMS editors / admins)
  router.get('/cms/workspace', requireAuth, (req: AuthenticatedRequest, res) => {
    const p = req.authUser?.permissions;
    const hasAnyCms =
      p?.manageIdentity ||
      p?.managePeople ||
      p?.manageSections ||
      p?.manageHomepage ||
      p?.manageMedia ||
      p?.manageMenus ||
      p?.manageAnnouncements ||
      p?.manageAppearance;

    if (!hasAnyCms) {
      res.status(403).json({ error: 'شما مجوز دسترسی به بخش مدیریت محتوا را ندارید.' });
      return;
    }

    const working = readWorkingCmsState(db);
    const snapRows = db
      .prepare('SELECT * FROM cms_snapshots ORDER BY version_number DESC LIMIT 30')
      .all() as unknown as SnapshotRow[];

    const snapshots: VersionSnapshot[] = snapRows.map(r => {
      const payload = JSON.parse(r.payload_json) as {
        identity: InstitutionalIdentity;
        sections: SiteSection[];
        homepage: HomepageConfig;
        menus: MenuItem[];
        appearance: AppearanceSettings;
      };
      return {
        id: r.id,
        versionNumber: r.version_number,
        timestamp: r.created_at,
        publishedAt: r.published_at,
        authorId: r.author_id,
        author: r.author_name,
        changesSummary: r.changes_summary,
        identity: payload.identity,
        sections: payload.sections,
        homepage: payload.homepage,
        menus: payload.menus,
        appearance: payload.appearance,
        status: r.status,
      };
    });

    res.json({
      ...working,
      people: readPeople(db, false),
      researchCenters: readResearchCenters(db),
      announcements: readAnnouncements(db, false),
      snapshots,
    });
  });

  // 23.1 Institutional Identity
  router.put('/cms/identity', requirePermission(db, 'manageIdentity', 'cms_identity'), (req: AuthenticatedRequest, res) => {
    const parsed = identitySchema.safeParse(req.body);
    if (!parsed.success || !req.authUser) {
      res.status(400).json({ error: parsed.success ? 'نامعتبر' : parsed.error.issues[0]?.message });
      return;
    }
    const now = new Date().toISOString();
    db.prepare('UPDATE cms_identity SET data_json = ?, updated_at = ?, updated_by = ? WHERE id = 1').run(
      JSON.stringify(parsed.data),
      now,
      req.authUser.id
    );
    recordAuditLog(db, {
      actorUserId: req.authUser.id,
      actorEmail: req.authUser.email,
      actorRoles: req.authUser.roles,
      action: 'update',
      resourceType: 'cms_identity',
      resourceId: '1',
      newValueSummary: parsed.data.fullName,
      outcome: 'success',
      ipAddress: req.ip ?? null,
    });
    res.json({ identity: parsed.data });
  });

  // 23.2 People Profiles
  router.post('/cms/people', requirePermission(db, 'managePeople', 'people_profile'), (req: AuthenticatedRequest, res) => {
    const parsed = personSchema.safeParse(req.body);
    if (!parsed.success || !req.authUser) {
      res.status(400).json({ error: parsed.success ? 'نامعتبر' : parsed.error.issues[0]?.message });
      return;
    }

    const id = 'p-' + crypto.randomUUID();
    const now = new Date().toISOString();
    const d = parsed.data;

    db.exec('BEGIN');
    try {
      db.prepare(`
        INSERT INTO people_profiles (
          id, user_id, full_name, avatar_url, academic_title, organizational_role, specialty,
          research_interests_json, short_bio, cv_summary, public_email, show_email,
          academic_page_url, category, is_active, display_order, created_at, updated_at
        ) VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id,
        d.fullName,
        d.avatarUrl,
        d.academicTitle,
        d.organizationalRole,
        d.specialty,
        JSON.stringify(d.researchInterests),
        d.shortBio,
        d.cvSummary,
        d.email,
        d.showEmail ? 1 : 0,
        d.academicPageUrl ?? '',
        d.category,
        d.isActive ? 1 : 0,
        d.displayOrder,
        now,
        now
      );
      const insLink = db.prepare('INSERT OR IGNORE INTO person_research_centers (person_id, center_id) VALUES (?, ?)');
      for (const cid of d.researchCenterIds) {
        insLink.run(id, cid);
      }
      recordAuditLog(db, {
        actorUserId: req.authUser.id,
        actorEmail: req.authUser.email,
        actorRoles: req.authUser.roles,
        action: 'create',
        resourceType: 'people_profile',
        resourceId: id,
        newValueSummary: d.fullName,
        outcome: 'success',
        ipAddress: req.ip ?? null,
      });
      db.exec('COMMIT');
    } catch {
      db.exec('ROLLBACK');
      res.status(500).json({ error: 'خطا در ایجاد پروفایل عضو.' });
      return;
    }

    res.status(201).json({ person: { id, ...d } });
  });

  router.put('/cms/people/:id', requirePermission(db, 'managePeople', 'people_profile'), (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id);
    const parsed = personSchema.safeParse(req.body);
    if (!parsed.success || !req.authUser) {
      res.status(400).json({ error: parsed.success ? 'نامعتبر' : parsed.error.issues[0]?.message });
      return;
    }

    const existing = db.prepare('SELECT full_name FROM people_profiles WHERE id = ?').get(id) as { full_name: string } | undefined;
    if (!existing) {
      res.status(404).json({ error: 'پروفایل یافت نشد.' });
      return;
    }

    const d = parsed.data;
    const now = new Date().toISOString();
    db.exec('BEGIN');
    try {
      db.prepare(`
        UPDATE people_profiles SET
          full_name = ?, avatar_url = ?, academic_title = ?, organizational_role = ?,
          specialty = ?, research_interests_json = ?, short_bio = ?, cv_summary = ?,
          public_email = ?, show_email = ?, academic_page_url = ?, category = ?,
          is_active = ?, display_order = ?, updated_at = ?
        WHERE id = ?
      `).run(
        d.fullName,
        d.avatarUrl,
        d.academicTitle,
        d.organizationalRole,
        d.specialty,
        JSON.stringify(d.researchInterests),
        d.shortBio,
        d.cvSummary,
        d.email,
        d.showEmail ? 1 : 0,
        d.academicPageUrl ?? '',
        d.category,
        d.isActive ? 1 : 0,
        d.displayOrder,
        now,
        id
      );

      db.prepare('DELETE FROM person_research_centers WHERE person_id = ?').run(id);
      const insLink = db.prepare('INSERT OR IGNORE INTO person_research_centers (person_id, center_id) VALUES (?, ?)');
      for (const cid of d.researchCenterIds) {
        insLink.run(id, cid);
      }

      recordAuditLog(db, {
        actorUserId: req.authUser.id,
        actorEmail: req.authUser.email,
        actorRoles: req.authUser.roles,
        action: 'update',
        resourceType: 'people_profile',
        resourceId: id,
        oldValueSummary: existing.full_name,
        newValueSummary: d.fullName,
        outcome: 'success',
        ipAddress: req.ip ?? null,
      });
      db.exec('COMMIT');
    } catch {
      db.exec('ROLLBACK');
      res.status(500).json({ error: 'خطا در ویرایش پروفایل.' });
      return;
    }

    res.json({ person: { id, ...d } });
  });

  router.delete('/cms/people/:id', requirePermission(db, 'managePeople', 'people_profile'), (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id);
    if (!req.authUser) return;
    const existing = db.prepare('SELECT full_name FROM people_profiles WHERE id = ?').get(id) as { full_name: string } | undefined;
    if (!existing) {
      res.status(404).json({ error: 'پروفایل یافت نشد.' });
      return;
    }
    db.prepare('DELETE FROM people_profiles WHERE id = ?').run(id);
    recordAuditLog(db, {
      actorUserId: req.authUser.id,
      actorEmail: req.authUser.email,
      actorRoles: req.authUser.roles,
      action: 'delete',
      resourceType: 'people_profile',
      resourceId: id,
      oldValueSummary: existing.full_name,
      outcome: 'success',
      ipAddress: req.ip ?? null,
    });
    res.json({ ok: true });
  });

  // 23.3 Site Sections & Reorder
  router.put('/cms/sections/:id', requirePermission(db, 'manageSections', 'site_section'), (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id);
    const parsed = siteSectionPatchSchema.safeParse(req.body);
    if (!parsed.success || !req.authUser) {
      res.status(400).json({ error: parsed.success ? 'نامعتبر' : parsed.error.issues[0]?.message });
      return;
    }
    const existing = db.prepare('SELECT * FROM site_sections WHERE id = ?').get(id) as SectionRow | undefined;
    if (!existing) {
      res.status(404).json({ error: 'بخش یافت نشد.' });
      return;
    }
    const d = parsed.data;
    const now = new Date().toISOString();
    db.prepare(`
      UPDATE site_sections SET
        is_enabled = ?, title = ?, subtitle = ?, description = ?, image_url = ?,
        display_order = ?, item_count = ?, read_more_link = ?, text_content = ?,
        target_audience = ?, updated_at = ?
      WHERE id = ?
    `).run(
      d.isEnabled !== undefined ? (d.isEnabled ? 1 : 0) : existing.is_enabled,
      d.title ?? existing.title,
      d.subtitle ?? existing.subtitle,
      d.description ?? existing.description,
      d.imageUrl ?? existing.image_url,
      d.displayOrder ?? existing.display_order,
      d.itemCount ?? existing.item_count,
      d.readMoreLink ?? existing.read_more_link,
      d.textContent ?? existing.text_content,
      d.targetAudience ?? existing.target_audience,
      now,
      id
    );

    recordAuditLog(db, {
      actorUserId: req.authUser.id,
      actorEmail: req.authUser.email,
      actorRoles: req.authUser.roles,
      action: 'update',
      resourceType: 'site_section',
      resourceId: id,
      oldValueSummary: existing.title,
      newValueSummary: d.title ?? existing.title,
      outcome: 'success',
      ipAddress: req.ip ?? null,
    });
    res.json({ ok: true });
  });

  router.put('/cms/sections-reorder', requirePermission(db, 'manageSections', 'site_section'), (req: AuthenticatedRequest, res) => {
    const parsed = z.object({ orderedIds: z.array(z.string().trim().min(1)).min(1) }).safeParse(req.body);
    if (!parsed.success || !req.authUser) {
      res.status(400).json({ error: 'ترتیب بخش‌ها نامعتبر است.' });
      return;
    }
    const now = new Date().toISOString();
    db.exec('BEGIN');
    try {
      const upd = db.prepare('UPDATE site_sections SET display_order = ?, updated_at = ? WHERE id = ?');
      parsed.data.orderedIds.forEach((secId, idx) => {
        upd.run(idx + 1, now, secId);
      });
      const hpRow = db.prepare('SELECT data_json FROM homepage_config WHERE id = 1').get() as { data_json: string };
      const hp = JSON.parse(hpRow.data_json) as HomepageConfig;
      hp.sectionOrder = parsed.data.orderedIds;
      db.prepare('UPDATE homepage_config SET data_json = ?, updated_at = ?, updated_by = ? WHERE id = 1').run(
        JSON.stringify(hp),
        now,
        req.authUser.id
      );
      recordAuditLog(db, {
        actorUserId: req.authUser.id,
        actorEmail: req.authUser.email,
        actorRoles: req.authUser.roles,
        action: 'reorder',
        resourceType: 'site_section',
        resourceId: 'homepage',
        outcome: 'success',
        ipAddress: req.ip ?? null,
      });
      db.exec('COMMIT');
    } catch {
      db.exec('ROLLBACK');
      res.status(500).json({ error: 'خطا در تغییر ترتیب بخش‌ها.' });
      return;
    }
    res.json({ ok: true });
  });

  // 23.4 Homepage Config
  router.put('/cms/homepage', requirePermission(db, 'manageHomepage', 'homepage_config'), (req: AuthenticatedRequest, res) => {
    const parsed = homepageSchema.safeParse(req.body);
    if (!parsed.success || !req.authUser) {
      res.status(400).json({ error: parsed.success ? 'نامعتبر' : parsed.error.issues[0]?.message });
      return;
    }
    const now = new Date().toISOString();
    db.prepare('UPDATE homepage_config SET data_json = ?, updated_at = ?, updated_by = ? WHERE id = 1').run(
      JSON.stringify(parsed.data),
      now,
      req.authUser.id
    );
    recordAuditLog(db, {
      actorUserId: req.authUser.id,
      actorEmail: req.authUser.email,
      actorRoles: req.authUser.roles,
      action: 'update',
      resourceType: 'homepage_config',
      resourceId: '1',
      newValueSummary: parsed.data.headline,
      outcome: 'success',
      ipAddress: req.ip ?? null,
    });
    res.json({ homepage: parsed.data });
  });

  // 23.6 Menus
  router.post('/cms/menus', requirePermission(db, 'manageMenus', 'menu'), (req: AuthenticatedRequest, res) => {
    const parsed = menuSchema.safeParse(req.body);
    if (!parsed.success || !req.authUser) {
      res.status(400).json({ error: parsed.success ? 'نامعتبر' : parsed.error.issues[0]?.message });
      return;
    }
    const id = 'm-' + crypto.randomUUID();
    const d = parsed.data;
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO menus (id, title, path, is_enabled, display_order, parent_id, is_external, target_group, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, d.title, d.path, d.isEnabled ? 1 : 0, d.displayOrder, d.parentId ?? null, d.isExternal ? 1 : 0, d.targetGroup, now);

    recordAuditLog(db, {
      actorUserId: req.authUser.id,
      actorEmail: req.authUser.email,
      actorRoles: req.authUser.roles,
      action: 'create',
      resourceType: 'menu',
      resourceId: id,
      newValueSummary: d.title,
      outcome: 'success',
      ipAddress: req.ip ?? null,
    });
    res.status(201).json({ menu: { ...d, id } });
  });

  router.put('/cms/menus/:id', requirePermission(db, 'manageMenus', 'menu'), (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id);
    const parsed = menuSchema.safeParse(req.body);
    if (!parsed.success || !req.authUser) {
      res.status(400).json({ error: parsed.success ? 'نامعتبر' : parsed.error.issues[0]?.message });
      return;
    }
    const d = parsed.data;
    const now = new Date().toISOString();
    const info = db
      .prepare(`
        UPDATE menus SET title = ?, path = ?, is_enabled = ?, display_order = ?, parent_id = ?, is_external = ?, target_group = ?, updated_at = ?
        WHERE id = ?
      `)
      .run(d.title, d.path, d.isEnabled ? 1 : 0, d.displayOrder, d.parentId ?? null, d.isExternal ? 1 : 0, d.targetGroup, now, id);

    if (info.changes === 0) {
      res.status(404).json({ error: 'آیتم منو یافت نشد.' });
      return;
    }
    recordAuditLog(db, {
      actorUserId: req.authUser.id,
      actorEmail: req.authUser.email,
      actorRoles: req.authUser.roles,
      action: 'update',
      resourceType: 'menu',
      resourceId: id,
      newValueSummary: d.title,
      outcome: 'success',
      ipAddress: req.ip ?? null,
    });
    res.json({ menu: { ...d, id } });
  });

  router.delete('/cms/menus/:id', requirePermission(db, 'manageMenus', 'menu'), (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id);
    if (!req.authUser) return;
    db.prepare('DELETE FROM menus WHERE id = ?').run(id);
    recordAuditLog(db, {
      actorUserId: req.authUser.id,
      actorEmail: req.authUser.email,
      actorRoles: req.authUser.roles,
      action: 'delete',
      resourceType: 'menu',
      resourceId: id,
      outcome: 'success',
      ipAddress: req.ip ?? null,
    });
    res.json({ ok: true });
  });

  // 23.7 Announcements & Calls
  router.post('/cms/announcements', requirePermission(db, 'manageAnnouncements', 'announcement'), (req: AuthenticatedRequest, res) => {
    const parsed = announcementSchema.safeParse(req.body);
    if (!parsed.success || !req.authUser) {
      res.status(400).json({ error: parsed.success ? 'نامعتبر' : parsed.error.issues[0]?.message });
      return;
    }
    const id = 'ann-' + crypto.randomUUID();
    const d = parsed.data;
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO announcements (
        id, type, title, content, image_url, attachment_media_id, start_date, end_date,
        status, is_active_call, created_by, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      d.type,
      d.title,
      d.content,
      d.imageUrl ?? '',
      d.attachmentMediaId ?? null,
      d.startDate,
      d.endDate,
      d.status,
      d.isActiveCall ? 1 : 0,
      req.authUser.id,
      now,
      now
    );

    recordAuditLog(db, {
      actorUserId: req.authUser.id,
      actorEmail: req.authUser.email,
      actorRoles: req.authUser.roles,
      action: 'create',
      resourceType: 'announcement',
      resourceId: id,
      newValueSummary: d.title,
      outcome: 'success',
      ipAddress: req.ip ?? null,
    });
    res.status(201).json({ announcement: { ...d, id } });
  });

  router.put('/cms/announcements/:id', requirePermission(db, 'manageAnnouncements', 'announcement'), (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id);
    const parsed = announcementSchema.safeParse(req.body);
    if (!parsed.success || !req.authUser) {
      res.status(400).json({ error: parsed.success ? 'نامعتبر' : parsed.error.issues[0]?.message });
      return;
    }
    const d = parsed.data;
    const now = new Date().toISOString();
    const info = db
      .prepare(`
        UPDATE announcements SET
          type = ?, title = ?, content = ?, image_url = ?, attachment_media_id = ?,
          start_date = ?, end_date = ?, status = ?, is_active_call = ?, updated_at = ?
        WHERE id = ?
      `)
      .run(
        d.type,
        d.title,
        d.content,
        d.imageUrl ?? '',
        d.attachmentMediaId ?? null,
        d.startDate,
        d.endDate,
        d.status,
        d.isActiveCall ? 1 : 0,
        now,
        id
      );

    if (info.changes === 0) {
      res.status(404).json({ error: 'اطلاعیه یافت نشد.' });
      return;
    }
    recordAuditLog(db, {
      actorUserId: req.authUser.id,
      actorEmail: req.authUser.email,
      actorRoles: req.authUser.roles,
      action: 'update',
      resourceType: 'announcement',
      resourceId: id,
      newValueSummary: d.title,
      outcome: 'success',
      ipAddress: req.ip ?? null,
    });
    res.json({ announcement: { ...d, id } });
  });

  // 23.8 Appearance & 23.9 Labels
  router.put('/cms/appearance', requirePermission(db, 'manageAppearance', 'appearance_settings'), (req: AuthenticatedRequest, res) => {
    const parsed = appearanceSchema.safeParse(req.body);
    if (!parsed.success || !req.authUser) {
      res.status(400).json({ error: parsed.success ? 'نامعتبر' : parsed.error.issues[0]?.message });
      return;
    }
    const now = new Date().toISOString();
    db.prepare('UPDATE appearance_settings SET data_json = ?, updated_at = ?, updated_by = ? WHERE id = 1').run(
      JSON.stringify(parsed.data),
      now,
      req.authUser.id
    );
    recordAuditLog(db, {
      actorUserId: req.authUser.id,
      actorEmail: req.authUser.email,
      actorRoles: req.authUser.roles,
      action: 'update',
      resourceType: 'appearance_settings',
      resourceId: '1',
      outcome: 'success',
      ipAddress: req.ip ?? null,
    });
    res.json({ appearance: parsed.data });
  });

  router.put('/cms/labels', requirePermission(db, 'manageAppearance', 'custom_labels'), (req: AuthenticatedRequest, res) => {
    const parsed = z.object({ key: z.string().trim().min(1).max(100).regex(/^[a-zA-Z0-9_.-]+$/), value: z.string().trim().min(1).max(500) }).safeParse(req.body);
    if (!parsed.success || !req.authUser) {
      res.status(400).json({ error: 'کلید یا مقدار برچسب نامعتبر است.' });
      return;
    }
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO custom_labels (label_key, label_value, updated_at) VALUES (?, ?, ?)
      ON CONFLICT(label_key) DO UPDATE SET label_value = excluded.label_value, updated_at = excluded.updated_at
    `).run(parsed.data.key, parsed.data.value, now);

    recordAuditLog(db, {
      actorUserId: req.authUser.id,
      actorEmail: req.authUser.email,
      actorRoles: req.authUser.roles,
      action: 'update',
      resourceType: 'custom_label',
      resourceId: parsed.data.key,
      newValueSummary: parsed.data.value,
      outcome: 'success',
      ipAddress: req.ip ?? null,
    });
    res.json({ ok: true });
  });

  // 23.10 Draft, Publish & Rollback
  router.post('/cms/snapshots/draft', requireAuth, (req: AuthenticatedRequest, res) => {
    const p = req.authUser?.permissions;
    if (!req.authUser || !(p?.manageIdentity || p?.manageSections || p?.manageHomepage || p?.manageAppearance || p?.manageMenus)) {
      res.status(403).json({ error: 'مجوز ایجاد پیش‌نویس ندارید.' });
      return;
    }
    const parsed = z.object({ summary: z.string().trim().min(2).max(300) }).safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'توضیح پیش‌نویس الزامی است.' });
      return;
    }

    const working = readWorkingCmsState(db);
    const maxVer = (db.prepare('SELECT COALESCE(MAX(version_number), 0) as mv FROM cms_snapshots').get() as { mv: number }).mv;
    const snapId = 'snap-' + crypto.randomUUID();
    const now = new Date().toISOString();

    const payload = {
      identity: working.identity,
      sections: working.sections,
      homepage: working.homepage,
      menus: working.menus,
      appearance: working.appearance,
    };

    db.prepare(`
      INSERT INTO cms_snapshots (id, version_number, author_id, author_name, changes_summary, payload_json, status, created_at, published_at)
      VALUES (?, ?, ?, ?, ?, ?, 'draft', ?, NULL)
    `).run(snapId, maxVer + 1, req.authUser.id, req.authUser.fullName, parsed.data.summary, JSON.stringify(payload), now);

    recordAuditLog(db, {
      actorUserId: req.authUser.id,
      actorEmail: req.authUser.email,
      actorRoles: req.authUser.roles,
      action: 'create_draft',
      resourceType: 'cms_snapshot',
      resourceId: snapId,
      newValueSummary: parsed.data.summary,
      outcome: 'success',
      ipAddress: req.ip ?? null,
    });

    res.status(201).json({ id: snapId, versionNumber: maxVer + 1 });
  });

  router.post('/cms/publish', requirePermission(db, 'publishContent', 'cms_snapshot'), (req: AuthenticatedRequest, res) => {
    if (!req.authUser) return;
    const working = readWorkingCmsState(db);
    const maxVer = (db.prepare('SELECT COALESCE(MAX(version_number), 0) as mv FROM cms_snapshots').get() as { mv: number }).mv;
    const snapId = 'snap-' + crypto.randomUUID();
    const now = new Date().toISOString();
    const summary = typeof req.body?.summary === 'string' && req.body.summary.trim()
      ? req.body.summary.trim()
      : 'انتشار رسمی نسخه جدید محتوایی';

    const payload = {
      identity: working.identity,
      sections: working.sections,
      homepage: working.homepage,
      menus: working.menus,
      appearance: working.appearance,
    };

    db.exec('BEGIN');
    try {
      db.prepare("UPDATE cms_snapshots SET status = 'archived' WHERE status = 'published'").run();
      db.prepare(`
        INSERT INTO cms_snapshots (id, version_number, author_id, author_name, changes_summary, payload_json, status, created_at, published_at)
        VALUES (?, ?, ?, ?, ?, ?, 'published', ?, ?)
      `).run(snapId, maxVer + 1, req.authUser.id, req.authUser.fullName, summary, JSON.stringify(payload), now, now);

      recordAuditLog(db, {
        actorUserId: req.authUser.id,
        actorEmail: req.authUser.email,
        actorRoles: req.authUser.roles,
        action: 'publish',
        resourceType: 'cms_snapshot',
        resourceId: snapId,
        newValueSummary: `v${maxVer + 1}: ${summary}`,
        outcome: 'success',
        ipAddress: req.ip ?? null,
      });
      db.exec('COMMIT');
    } catch {
      db.exec('ROLLBACK');
      res.status(500).json({ error: 'خطا در انتشار نسخه.' });
      return;
    }

    res.json({ id: snapId, versionNumber: maxVer + 1, publishedAt: now });
  });

  router.post('/cms/snapshots/:id/rollback', requirePermission(db, 'rollbackContent', 'cms_snapshot'), (req: AuthenticatedRequest, res) => {
    const snapId = String(req.params.id);
    if (!req.authUser) return;
    const target = db.prepare('SELECT * FROM cms_snapshots WHERE id = ?').get(snapId) as SnapshotRow | undefined;
    if (!target) {
      res.status(404).json({ error: 'نسخه موردنظر یافت نشد.' });
      return;
    }

    const payload = JSON.parse(target.payload_json) as {
      identity: InstitutionalIdentity;
      sections: SiteSection[];
      homepage: HomepageConfig;
      menus: MenuItem[];
      appearance: AppearanceSettings;
    };

    const now = new Date().toISOString();
    db.exec('BEGIN');
    try {
      db.prepare('UPDATE cms_identity SET data_json = ?, updated_at = ?, updated_by = ? WHERE id = 1').run(
        JSON.stringify(payload.identity),
        now,
        req.authUser.id
      );
      db.prepare('UPDATE homepage_config SET data_json = ?, updated_at = ?, updated_by = ? WHERE id = 1').run(
        JSON.stringify(payload.homepage),
        now,
        req.authUser.id
      );
      db.prepare('UPDATE appearance_settings SET data_json = ?, updated_at = ?, updated_by = ? WHERE id = 1').run(
        JSON.stringify(payload.appearance),
        now,
        req.authUser.id
      );

      for (const s of payload.sections) {
        db.prepare(`
          UPDATE site_sections SET
            is_enabled = ?, title = ?, subtitle = ?, description = ?, image_url = ?,
            display_order = ?, item_count = ?, read_more_link = ?, text_content = ?,
            target_audience = ?, updated_at = ?
          WHERE id = ?
        `).run(
          s.isEnabled ? 1 : 0,
          s.title,
          s.subtitle,
          s.description,
          s.imageUrl,
          s.displayOrder,
          s.itemCount,
          s.readMoreLink,
          s.textContent,
          s.targetAudience,
          now,
          s.id
        );
      }

      db.prepare('DELETE FROM menus').run();
      const insMenu = db.prepare(`
        INSERT INTO menus (id, title, path, is_enabled, display_order, parent_id, is_external, target_group, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const m of payload.menus) {
        insMenu.run(m.id, m.title, m.path, m.isEnabled ? 1 : 0, m.displayOrder, m.parentId ?? null, m.isExternal ? 1 : 0, m.targetGroup, now);
      }

      db.prepare("UPDATE cms_snapshots SET status = 'archived' WHERE status = 'published'").run();
      db.prepare("UPDATE cms_snapshots SET status = 'published', published_at = ? WHERE id = ?").run(now, snapId);

      recordAuditLog(db, {
        actorUserId: req.authUser.id,
        actorEmail: req.authUser.email,
        actorRoles: req.authUser.roles,
        action: 'rollback',
        resourceType: 'cms_snapshot',
        resourceId: snapId,
        newValueSummary: `Rolled back to v${target.version_number}`,
        outcome: 'success',
        ipAddress: req.ip ?? null,
      });
      db.exec('COMMIT');
    } catch {
      db.exec('ROLLBACK');
      res.status(500).json({ error: 'خطا در بازگردانی نسخه.' });
      return;
    }

    res.json({ ok: true, restoredVersion: target.version_number });
  });

  return router;
}
