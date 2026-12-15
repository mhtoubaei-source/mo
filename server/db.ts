import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  initialIdentity,
  initialResearchCenters,
  initialPeople,
  initialSections,
  initialHomepageConfig,
  initialMenus,
  initialAnnouncements,
  initialAppearance,
} from '../src/data/initialData.ts';

let dbInstance: DatabaseSync | null = null;

export function getDb(customPath?: string): DatabaseSync {
  if (dbInstance && !customPath) {
    return dbInstance;
  }

  const resolvedPath = customPath ?? process.env.MO_DB_PATH ?? path.resolve(process.cwd(), 'data', 'mo_portal.db');
  if (resolvedPath !== ':memory:') {
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  }

  const db = new DatabaseSync(resolvedPath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (resolvedPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }

  initializeSchema(db);
  seedReferenceData(db);

  if (!customPath) {
    dbInstance = db;
  }
  return db;
}

export function closeDb(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

export function initializeSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS roles (
      slug TEXT PRIMARY KEY,
      name_fa TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending_verification', 'suspended')),
      email_verified INTEGER NOT NULL DEFAULT 0,
      mfa_enabled INTEGER NOT NULL DEFAULT 0,
      failed_login_attempts INTEGER NOT NULL DEFAULT 0,
      locked_until TEXT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS research_centers (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      lead_person_id TEXT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_roles (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role_slug TEXT NOT NULL REFERENCES roles(slug) ON DELETE CASCADE,
      scope_center_id TEXT NULL REFERENCES research_centers(id) ON DELETE SET NULL,
      assigned_by TEXT NULL REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS idx_user_roles_unique
      ON user_roles(user_id, role_slug, COALESCE(scope_center_id, ''));
    CREATE INDEX IF NOT EXISTS idx_user_roles_user ON user_roles(user_id);

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      revoked INTEGER NOT NULL DEFAULT 0,
      user_agent TEXT NULL,
      ip_address TEXT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token_hash);

    CREATE TABLE IF NOT EXISTS password_resets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS email_verifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS people_profiles (
      id TEXT PRIMARY KEY,
      user_id TEXT NULL REFERENCES users(id) ON DELETE SET NULL,
      full_name TEXT NOT NULL,
      avatar_url TEXT NOT NULL DEFAULT '',
      academic_title TEXT NOT NULL DEFAULT '',
      organizational_role TEXT NOT NULL DEFAULT '',
      specialty TEXT NOT NULL DEFAULT '',
      research_interests_json TEXT NOT NULL DEFAULT '[]',
      short_bio TEXT NOT NULL DEFAULT '',
      cv_summary TEXT NOT NULL DEFAULT '',
      public_email TEXT NOT NULL DEFAULT '',
      show_email INTEGER NOT NULL DEFAULT 0,
      academic_page_url TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      display_order INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS person_research_centers (
      person_id TEXT NOT NULL REFERENCES people_profiles(id) ON DELETE CASCADE,
      center_id TEXT NOT NULL REFERENCES research_centers(id) ON DELETE CASCADE,
      PRIMARY KEY (person_id, center_id)
    );

    CREATE TABLE IF NOT EXISTS media_assets (
      id TEXT PRIMARY KEY,
      storage_key TEXT NOT NULL UNIQUE,
      original_name TEXT NOT NULL,
      display_name TEXT NOT NULL,
      category TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      byte_size INTEGER NOT NULL,
      alt_text TEXT NOT NULL DEFAULT '',
      is_private INTEGER NOT NULL DEFAULT 1,
      uploader_id TEXT NULL REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cms_identity (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      data_json TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      updated_by TEXT NULL REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS site_sections (
      id TEXT PRIMARY KEY,
      key TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      is_enabled INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      display_order INTEGER NOT NULL DEFAULT 1,
      item_count INTEGER NOT NULL DEFAULT 4,
      read_more_link TEXT NOT NULL DEFAULT '',
      text_content TEXT NOT NULL DEFAULT '',
      target_audience TEXT NOT NULL DEFAULT 'all',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS homepage_config (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      data_json TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      updated_by TEXT NULL REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS menus (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      path TEXT NOT NULL,
      is_enabled INTEGER NOT NULL DEFAULT 1,
      display_order INTEGER NOT NULL DEFAULT 1,
      parent_id TEXT NULL REFERENCES menus(id) ON DELETE SET NULL,
      is_external INTEGER NOT NULL DEFAULT 0,
      target_group TEXT NOT NULL DEFAULT 'public',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL CHECK (type IN ('announcement', 'call')),
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      image_url TEXT NOT NULL DEFAULT '',
      attachment_media_id TEXT NULL REFERENCES media_assets(id) ON DELETE SET NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'scheduled', 'archived')),
      is_active_call INTEGER NOT NULL DEFAULT 0,
      created_by TEXT NULL REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS appearance_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      data_json TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      updated_by TEXT NULL REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS custom_labels (
      label_key TEXT PRIMARY KEY,
      label_value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cms_snapshots (
      id TEXT PRIMARY KEY,
      version_number INTEGER NOT NULL UNIQUE,
      author_id TEXT NULL REFERENCES users(id) ON DELETE SET NULL,
      author_name TEXT NOT NULL,
      changes_summary TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('draft', 'published', 'archived')),
      created_at TEXT NOT NULL,
      published_at TEXT NULL
    );

    CREATE TABLE IF NOT EXISTS research_projects (
      id TEXT PRIMARY KEY,
      center_id TEXT NOT NULL REFERENCES research_centers(id) ON DELETE RESTRICT,
      fiscal_year TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      supervisor_user_id TEXT NULL REFERENCES users(id) ON DELETE SET NULL,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'closed', 'archived')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS research_submissions (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES research_projects(id) ON DELETE RESTRICT,
      center_id TEXT NOT NULL REFERENCES research_centers(id) ON DELETE RESTRICT,
      author_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      supervisor_user_id TEXT NULL REFERENCES users(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      abstract TEXT NOT NULL,
      keywords_json TEXT NOT NULL DEFAULT '[]',
      current_stage INTEGER NOT NULL DEFAULT 1 CHECK (current_stage BETWEEN 1 AND 7),
      stage_status TEXT NOT NULL DEFAULT 'submitted',
      manuscript_media_id TEXT NULL REFERENCES media_assets(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_submissions_author ON research_submissions(author_user_id);
    CREATE INDEX IF NOT EXISTS idx_submissions_center ON research_submissions(center_id);

    CREATE TABLE IF NOT EXISTS submission_assignments (
      id TEXT PRIMARY KEY,
      submission_id TEXT NOT NULL REFERENCES research_submissions(id) ON DELETE CASCADE,
      reviewer_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      evaluation_round INTEGER NOT NULL CHECK (evaluation_round IN (1, 2, 3)),
      assigned_by TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'declined')),
      assigned_at TEXT NOT NULL,
      UNIQUE(submission_id, reviewer_user_id, evaluation_round)
    );

    CREATE TABLE IF NOT EXISTS submission_evaluations (
      id TEXT PRIMARY KEY,
      submission_id TEXT NOT NULL REFERENCES research_submissions(id) ON DELETE CASCADE,
      assignment_id TEXT NOT NULL REFERENCES submission_assignments(id) ON DELETE CASCADE,
      reviewer_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      round INTEGER NOT NULL CHECK (round IN (1, 2, 3)),
      score INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
      decision TEXT NOT NULL CHECK (decision IN ('approve', 'minor_revision', 'major_revision', 'reject')),
      confidential_comments TEXT NOT NULL DEFAULT '',
      author_feedback TEXT NOT NULL,
      attachment_media_id TEXT NULL REFERENCES media_assets(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS submission_stage_history (
      id TEXT PRIMARY KEY,
      submission_id TEXT NOT NULL REFERENCES research_submissions(id) ON DELETE CASCADE,
      stage INTEGER NOT NULL CHECK (stage BETWEEN 1 AND 7),
      status TEXT NOT NULL,
      actor_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      comments TEXT NOT NULL DEFAULT '',
      decision TEXT NULL,
      document_media_id TEXT NULL REFERENCES media_assets(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS scientific_meetings (
      id TEXT PRIMARY KEY,
      submission_id TEXT NOT NULL REFERENCES research_submissions(id) ON DELETE CASCADE,
      scheduled_at TEXT NOT NULL,
      location_or_link TEXT NOT NULL,
      agenda TEXT NOT NULL,
      minutes_summary TEXT NOT NULL DEFAULT '',
      decision TEXT NOT NULL DEFAULT '',
      created_by TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      event_type TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      target_type TEXT NULL,
      target_id TEXT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_user_id TEXT NULL REFERENCES users(id) ON DELETE SET NULL,
      actor_email TEXT NOT NULL,
      actor_roles_json TEXT NOT NULL DEFAULT '[]',
      action TEXT NOT NULL,
      resource_type TEXT NOT NULL,
      resource_id TEXT NOT NULL,
      old_value_summary TEXT NULL,
      new_value_summary TEXT NULL,
      outcome TEXT NOT NULL CHECK (outcome IN ('success', 'denied', 'error')),
      ip_address TEXT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);
  `);
}

function seedReferenceData(db: DatabaseSync): void {
  const now = new Date().toISOString();

  // Seed canonical RBAC roles
  const roles = [
    ['public_visitor', 'بازدیدکننده عمومی', 'دسترسی فقط به محتوای منتشرشده عمومی'],
    ['researcher', 'پژوهشگر', 'ثبت پیشنهاد پژوهش و پیگیری پرونده‌های خود'],
    ['academic_supervisor', 'استاد راهبر', 'راهبری علمی پروژه‌ها و بررسی پیشرفت پژوهشگران تحت سرپرستی'],
    ['reviewer', 'داور علمی', 'ارزیابی پرونده‌های ارجاع‌شده و ثبت گزارش محرمانه'],
    ['content_manager', 'مدیر محتوا (CMS)', 'مدیریت صفحات عمومی، افراد، رسانه‌ها، منوها و انتشار محتوا'],
    ['research_admin', 'مدیر پژوهش', 'مدیریت هسته‌های علمی، پروژه‌های سالانه، ارجاع داوری و مراحل ۷ گانه'],
    ['system_admin', 'مدیر سیستم', 'مدیریت حساب‌های کاربری، نقش‌ها و گزارش‌های حسابرسی'],
    ['super_admin', 'مدیر ارشد (Super Admin)', 'دسترسی کامل به تمامی ماژول‌های مدیریتی، امنیتی و محتوایی'],
  ] as const;

  const insertRole = db.prepare(
    'INSERT OR IGNORE INTO roles (slug, name_fa, description) VALUES (?, ?, ?)'
  );
  for (const [slug, nameFa, desc] of roles) {
    insertRole.run(slug, nameFa, desc);
  }

  // Seed initial CMS identity if absent
  const hasIdentity = db.prepare('SELECT id FROM cms_identity WHERE id = 1').get();
  if (!hasIdentity) {
    db.prepare('INSERT INTO cms_identity (id, data_json, updated_at) VALUES (1, ?, ?)').run(
      JSON.stringify(initialIdentity),
      now
    );
  }

  // Seed initial Research Centers if absent
  const centerCount = (db.prepare('SELECT COUNT(*) as cnt FROM research_centers').get() as { cnt: number }).cnt;
  if (centerCount === 0) {
    const insCenter = db.prepare(
      'INSERT INTO research_centers (id, code, title, description, image_url, lead_person_id, is_active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)'
    );
    for (const rc of initialResearchCenters) {
      insCenter.run(rc.id, rc.code, rc.title, rc.description, rc.imageUrl, rc.leadId, now, now);
    }

    // Seed initial Annual Research Projects separated from permanent centers
    const insProj = db.prepare(
      'INSERT INTO research_projects (id, center_id, fiscal_year, title, description, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    insProj.run(
      'proj-1405-ai',
      'rc-1',
      '1405',
      'برنامه سالانه ۱۴۰۵ هوش مصنوعی قابل اعتماد و مدل‌های بومی',
      'حمایت از طرح‌های پژوهشی و مقالات علمی در حوزه مدل‌های زبانی فارسی و ایمنی هوش مصنوعی.',
      'active',
      now,
      now
    );
    insProj.run(
      'proj-1405-qn',
      'rc-2',
      '1405',
      'برنامه سالانه ۱۴۰۵ حسگرهای کوانتومی و نانوساختارها',
      'توسعه نمونه‌های آزمایشگاهی حسگرهای اپتیکی و ارتباطات امن کوانتومی.',
      'active',
      now,
      now
    );
  }

  // Seed initial People profiles if absent
  const peopleCount = (db.prepare('SELECT COUNT(*) as cnt FROM people_profiles').get() as { cnt: number }).cnt;
  if (peopleCount === 0) {
    const insPerson = db.prepare(`
      INSERT INTO people_profiles (
        id, full_name, avatar_url, academic_title, organizational_role, specialty,
        research_interests_json, short_bio, cv_summary, public_email, show_email,
        academic_page_url, category, is_active, display_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insLink = db.prepare(
      'INSERT OR IGNORE INTO person_research_centers (person_id, center_id) VALUES (?, ?)'
    );
    for (const p of initialPeople) {
      insPerson.run(
        p.id,
        p.fullName,
        p.avatarUrl,
        p.academicTitle,
        p.organizationalRole,
        p.specialty,
        JSON.stringify(p.researchInterests),
        p.shortBio,
        p.cvSummary,
        p.email,
        p.showEmail ? 1 : 0,
        p.academicPageUrl ?? '',
        p.category,
        p.isActive ? 1 : 0,
        p.displayOrder,
        now,
        now
      );
      for (const cid of p.researchCenterIds) {
        insLink.run(p.id, cid);
      }
    }
  }

  // Seed site sections
  const sectionCount = (db.prepare('SELECT COUNT(*) as cnt FROM site_sections').get() as { cnt: number }).cnt;
  if (sectionCount === 0) {
    const insSec = db.prepare(`
      INSERT INTO site_sections (
        id, key, name, is_enabled, title, subtitle, description, image_url,
        display_order, item_count, read_more_link, text_content, target_audience, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const s of initialSections) {
      insSec.run(
        s.id,
        s.key,
        s.name,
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
        now
      );
    }
  }

  // Seed homepage config
  const hasHomepage = db.prepare('SELECT id FROM homepage_config WHERE id = 1').get();
  if (!hasHomepage) {
    db.prepare('INSERT INTO homepage_config (id, data_json, updated_at) VALUES (1, ?, ?)').run(
      JSON.stringify(initialHomepageConfig),
      now
    );
  }

  // Seed menus
  const menuCount = (db.prepare('SELECT COUNT(*) as cnt FROM menus').get() as { cnt: number }).cnt;
  if (menuCount === 0) {
    const insMenu = db.prepare(`
      INSERT INTO menus (id, title, path, is_enabled, display_order, parent_id, is_external, target_group, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const m of initialMenus) {
      insMenu.run(m.id, m.title, m.path, m.isEnabled ? 1 : 0, m.displayOrder, null, m.isExternal ? 1 : 0, m.targetGroup, now);
    }
  }

  // Seed announcements
  const annCount = (db.prepare('SELECT COUNT(*) as cnt FROM announcements').get() as { cnt: number }).cnt;
  if (annCount === 0) {
    const insAnn = db.prepare(`
      INSERT INTO announcements (
        id, type, title, content, image_url, attachment_media_id, start_date, end_date,
        status, is_active_call, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?)
    `);
    for (const a of initialAnnouncements) {
      insAnn.run(
        a.id,
        a.type,
        a.title,
        a.content,
        a.imageUrl ?? '',
        a.startDate,
        a.endDate,
        a.status,
        a.isActiveCall ? 1 : 0,
        now,
        now
      );
    }
  }

  // Seed appearance
  const hasAppearance = db.prepare('SELECT id FROM appearance_settings WHERE id = 1').get();
  if (!hasAppearance) {
    db.prepare('INSERT INTO appearance_settings (id, data_json, updated_at) VALUES (1, ?, ?)').run(
      JSON.stringify(initialAppearance),
      now
    );
  }

  // Seed initial published CMS snapshot v1
  const snapCount = (db.prepare('SELECT COUNT(*) as cnt FROM cms_snapshots').get() as { cnt: number }).cnt;
  if (snapCount === 0) {
    const payload = {
      identity: initialIdentity,
      sections: initialSections,
      homepage: initialHomepageConfig,
      menus: initialMenus,
      appearance: initialAppearance,
    };
    db.prepare(`
      INSERT INTO cms_snapshots (id, version_number, author_id, author_name, changes_summary, payload_json, status, created_at, published_at)
      VALUES (?, 1, NULL, ?, ?, ?, 'published', ?, ?)
    `).run(
      'snap-' + crypto.randomUUID(),
      'سیستم مرکزی',
      'نسخه پایه اولیه سامانه پژوهشگاه',
      JSON.stringify(payload),
      now,
      now
    );
  }
}
