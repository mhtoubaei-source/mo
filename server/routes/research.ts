import { Router } from 'express';
import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import {
  assignReviewerSchema,
  researchCenterSchema,
  researchProjectSchema,
  scheduleMeetingSchema,
  stageTransitionSchema,
  submissionCreateSchema,
  submitEvaluationSchema,
} from '../../src/lib/validation.ts';
import type {
  NotificationItem,
  ResearchProject,
  ResearchStageKey,
  ResearchStageNumber,
  ResearchSubmission,
  ScientificMeeting,
  StageStatus,
  SubmissionAssignment,
  SubmissionEvaluation,
  SubmissionStageHistory,
} from '../../src/types/research.ts';
import { requireAuth, requirePermission, type AuthenticatedRequest } from '../middleware.ts';
import { createNotification, recordAuditLog } from '../audit.ts';

const STAGE_KEYS: Record<ResearchStageNumber, ResearchStageKey> = {
  1: 'article_submission',
  2: 'first_evaluation',
  3: 'second_evaluation',
  4: 'third_evaluation',
  5: 'scientific_meeting',
  6: 'article_publication',
  7: 'completion',
};

interface SubmissionRow {
  id: string;
  project_id: string;
  project_title?: string;
  center_id: string;
  center_title?: string;
  author_user_id: string;
  author_name?: string;
  supervisor_user_id: string | null;
  supervisor_name?: string | null;
  title: string;
  abstract: string;
  keywords_json: string;
  current_stage: ResearchStageNumber;
  stage_status: StageStatus;
  manuscript_media_id: string | null;
  manuscript_file_name?: string | null;
  created_at: string;
  updated_at: string;
}

export function createResearchRouter(db: DatabaseSync): Router {
  const router = Router();

  function canViewSubmission(user: NonNullable<AuthenticatedRequest['authUser']>, sub: SubmissionRow): boolean {
    if (user.permissions.manageResearchWorkflow) return true;
    if (sub.author_user_id === user.id) return true;
    if (sub.supervisor_user_id && sub.supervisor_user_id === user.id) return true;
    const assigned = db
      .prepare('SELECT 1 FROM submission_assignments WHERE submission_id = ? AND reviewer_user_id = ?')
      .get(sub.id, user.id);
    return Boolean(assigned);
  }

  // Permanent Research Centers
  router.get('/centers', (_req, res) => {
    const rows = db.prepare('SELECT * FROM research_centers WHERE is_active = 1 ORDER BY created_at ASC').all() as Array<{
      id: string;
      code: string;
      title: string;
      description: string;
      image_url: string;
      lead_person_id: string | null;
      is_active: number;
    }>;
    res.json({
      centers: rows.map(r => ({
        id: r.id,
        code: r.code,
        title: r.title,
        description: r.description,
        imageUrl: r.image_url,
        leadId: r.lead_person_id,
        membersCount: (db.prepare('SELECT COUNT(*) as cnt FROM person_research_centers WHERE center_id = ?').get(r.id) as { cnt: number }).cnt,
        isActive: Boolean(r.is_active),
      })),
    });
  });

  router.post('/centers', requirePermission(db, 'manageResearchCenters', 'research_center'), (req: AuthenticatedRequest, res) => {
    const parsed = researchCenterSchema.safeParse(req.body);
    if (!parsed.success || !req.authUser) {
      res.status(400).json({ error: parsed.success ? 'نامعتبر' : parsed.error.issues[0]?.message });
      return;
    }
    const id = 'rc-' + crypto.randomUUID();
    const now = new Date().toISOString();
    const d = parsed.data;
    try {
      db.prepare(`
        INSERT INTO research_centers (id, code, title, description, image_url, lead_person_id, is_active, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(id, d.code, d.title, d.description, d.imageUrl, d.leadId ?? null, d.isActive === false ? 0 : 1, now, now);
    } catch {
      res.status(409).json({ error: 'کد هسته علمی تکراری است.' });
      return;
    }

    recordAuditLog(db, {
      actorUserId: req.authUser.id,
      actorEmail: req.authUser.email,
      actorRoles: req.authUser.roles,
      action: 'create',
      resourceType: 'research_center',
      resourceId: id,
      newValueSummary: d.title,
      outcome: 'success',
      ipAddress: req.ip ?? null,
    });
    res.status(201).json({ id, ...d });
  });

  // Annual Research Projects (Separated from permanent Research Centers)
  router.get('/projects', requireAuth, (_req, res) => {
    const rows = db
      .prepare(`
        SELECT rp.*, rc.title as center_title, u.full_name as supervisor_name
        FROM research_projects rp
        JOIN research_centers rc ON rc.id = rp.center_id
        LEFT JOIN users u ON u.id = rp.supervisor_user_id
        ORDER BY rp.fiscal_year DESC, rp.created_at DESC
      `)
      .all() as Array<{
        id: string;
        center_id: string;
        center_title: string;
        fiscal_year: string;
        title: string;
        description: string;
        supervisor_user_id: string | null;
        supervisor_name: string | null;
        status: 'active' | 'closed' | 'archived';
        created_at: string;
        updated_at: string;
      }>;

    const projects: ResearchProject[] = rows.map(r => ({
      id: r.id,
      centerId: r.center_id,
      centerTitle: r.center_title,
      fiscalYear: r.fiscal_year,
      title: r.title,
      description: r.description,
      supervisorUserId: r.supervisor_user_id,
      supervisorName: r.supervisor_name,
      status: r.status,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
    res.json({ projects });
  });

  router.post('/projects', requirePermission(db, 'manageResearchWorkflow', 'research_project'), (req: AuthenticatedRequest, res) => {
    const parsed = researchProjectSchema.safeParse(req.body);
    if (!parsed.success || !req.authUser) {
      res.status(400).json({ error: parsed.success ? 'نامعتبر' : parsed.error.issues[0]?.message });
      return;
    }
    const id = 'proj-' + crypto.randomUUID();
    const now = new Date().toISOString();
    const d = parsed.data;
    db.prepare(`
      INSERT INTO research_projects (id, center_id, fiscal_year, title, description, supervisor_user_id, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, d.centerId, d.fiscalYear, d.title, d.description, d.supervisorUserId ?? null, d.status ?? 'active', now, now);

    recordAuditLog(db, {
      actorUserId: req.authUser.id,
      actorEmail: req.authUser.email,
      actorRoles: req.authUser.roles,
      action: 'create',
      resourceType: 'research_project',
      resourceId: id,
      newValueSummary: d.title,
      outcome: 'success',
      ipAddress: req.ip ?? null,
    });
    res.status(201).json({ id, ...d });
  });

  // Scoped Research Submissions List
  router.get('/submissions', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.authUser) return;
    const u = req.authUser;

    // Content Manager without research roles MUST be rejected from confidential research submissions
    const hasResearchAccess =
      u.permissions.manageResearchWorkflow ||
      u.permissions.submitResearch ||
      u.permissions.reviewSubmissions ||
      u.permissions.superviseSubmissions;

    if (!hasResearchAccess) {
      recordAuditLog(db, {
        actorUserId: u.id,
        actorEmail: u.email,
        actorRoles: u.roles,
        action: 'read_submissions_blocked',
        resourceType: 'research_submission',
        resourceId: 'list',
        outcome: 'denied',
        ipAddress: req.ip ?? null,
      });
      res.status(403).json({ error: 'نقش مدیریت محتوا دسترسی به پرونده‌های پژوهشی ندارد.' });
      return;
    }

    const baseQuery = `
      SELECT rs.*, rp.title as project_title, rc.title as center_title,
             au.full_name as author_name, su.full_name as supervisor_name,
             ma.original_name as manuscript_file_name
      FROM research_submissions rs
      JOIN research_projects rp ON rp.id = rs.project_id
      JOIN research_centers rc ON rc.id = rs.center_id
      JOIN users au ON au.id = rs.author_user_id
      LEFT JOIN users su ON su.id = rs.supervisor_user_id
      LEFT JOIN media_assets ma ON ma.id = rs.manuscript_media_id
    `;

    let rows: SubmissionRow[];
    if (u.permissions.manageResearchWorkflow) {
      rows = db.prepare(`${baseQuery} ORDER BY rs.updated_at DESC`).all() as unknown as SubmissionRow[];
    } else {
      rows = db
        .prepare(`
          ${baseQuery}
          WHERE rs.author_user_id = ?
             OR rs.supervisor_user_id = ?
             OR EXISTS (SELECT 1 FROM submission_assignments sa WHERE sa.submission_id = rs.id AND sa.reviewer_user_id = ?)
          ORDER BY rs.updated_at DESC
        `)
        .all(u.id, u.id, u.id) as unknown as SubmissionRow[];
    }

    const submissions: ResearchSubmission[] = rows.map(r => ({
      id: r.id,
      projectId: r.project_id,
      projectTitle: r.project_title,
      centerId: r.center_id,
      centerTitle: r.center_title,
      authorUserId: r.author_user_id,
      authorName: r.author_name,
      supervisorUserId: r.supervisor_user_id,
      supervisorName: r.supervisor_name,
      title: r.title,
      abstract: r.abstract,
      keywords: JSON.parse(r.keywords_json) as string[],
      currentStage: r.current_stage,
      stageKey: STAGE_KEYS[r.current_stage],
      stageStatus: r.stage_status,
      manuscriptMediaId: r.manuscript_media_id,
      manuscriptFileName: r.manuscript_file_name ?? null,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));

    res.json({ submissions });
  });

  // Scoped Submission Detail (strips confidential reviewer notes & identities for authors)
  router.get('/submissions/:id', requireAuth, (req: AuthenticatedRequest, res) => {
    const id = String(req.params.id);
    if (!req.authUser) return;
    const u = req.authUser;

    const row = db
      .prepare(`
        SELECT rs.*, rp.title as project_title, rc.title as center_title,
               au.full_name as author_name, su.full_name as supervisor_name,
               ma.original_name as manuscript_file_name
        FROM research_submissions rs
        JOIN research_projects rp ON rp.id = rs.project_id
        JOIN research_centers rc ON rc.id = rs.center_id
        JOIN users au ON au.id = rs.author_user_id
        LEFT JOIN users su ON su.id = rs.supervisor_user_id
        LEFT JOIN media_assets ma ON ma.id = rs.manuscript_media_id
        WHERE rs.id = ?
      `)
      .get(id) as SubmissionRow | undefined;

    if (!row) {
      res.status(404).json({ error: 'پرونده پژوهشی یافت نشد.' });
      return;
    }

    if (!canViewSubmission(u, row)) {
      recordAuditLog(db, {
        actorUserId: u.id,
        actorEmail: u.email,
        actorRoles: u.roles,
        action: 'read_submission_denied',
        resourceType: 'research_submission',
        resourceId: id,
        outcome: 'denied',
        ipAddress: req.ip ?? null,
      });
      res.status(403).json({ error: 'شما مجوز مشاهده این پرونده پژوهشی را ندارید.' });
      return;
    }

    const isAdminOrSupervisor = u.permissions.manageResearchWorkflow || row.supervisor_user_id === u.id;
    const isAuthorOnly = row.author_user_id === u.id && !isAdminOrSupervisor;

    const assignmentRows = db
      .prepare(`
        SELECT sa.*, u.full_name as reviewer_name
        FROM submission_assignments sa
        JOIN users u ON u.id = sa.reviewer_user_id
        WHERE sa.submission_id = ?
        ORDER BY sa.evaluation_round ASC
      `)
      .all(id) as Array<{
        id: string;
        submission_id: string;
        reviewer_user_id: string;
        reviewer_name: string;
        evaluation_round: 1 | 2 | 3;
        assigned_by: string;
        status: 'pending' | 'completed' | 'declined';
        assigned_at: string;
      }>;

    // Blind review protection: authors do NOT see reviewer names or other reviewers' pending assignments
    const assignments: SubmissionAssignment[] = isAuthorOnly
      ? []
      : assignmentRows
          .filter(a => isAdminOrSupervisor || a.reviewer_user_id === u.id)
          .map(a => ({
            id: a.id,
            submissionId: a.submission_id,
            reviewerUserId: a.reviewer_user_id,
            reviewerName: a.reviewer_name,
            evaluationRound: a.evaluation_round,
            assignedBy: a.assigned_by,
            status: a.status,
            assignedAt: a.assigned_at,
          }));

    const evalRows = db
      .prepare(`
        SELECT se.*, u.full_name as reviewer_name
        FROM submission_evaluations se
        JOIN users u ON u.id = se.reviewer_user_id
        WHERE se.submission_id = ?
        ORDER BY se.round ASC, se.created_at DESC
      `)
      .all(id) as Array<{
        id: string;
        submission_id: string;
        assignment_id: string;
        reviewer_user_id: string;
        reviewer_name: string;
        round: 1 | 2 | 3;
        score: number;
        decision: 'approve' | 'minor_revision' | 'major_revision' | 'reject';
        confidential_comments: string;
        author_feedback: string;
        attachment_media_id: string | null;
        created_at: string;
        updated_at: string;
      }>;

    const evaluations: SubmissionEvaluation[] = evalRows
      .filter(e => isAdminOrSupervisor || isAuthorOnly || e.reviewer_user_id === u.id)
      .map(e => ({
        id: e.id,
        submissionId: e.submission_id,
        assignmentId: e.assignment_id,
        // Hide reviewer identity & confidential comments from author
        reviewerUserId: isAuthorOnly ? undefined : e.reviewer_user_id,
        reviewerName: isAuthorOnly ? `داور مرحله ${e.round}` : e.reviewer_name,
        round: e.round,
        score: e.score,
        decision: e.decision,
        confidentialComments: isAuthorOnly ? undefined : e.confidential_comments,
        authorFeedback: e.author_feedback,
        attachmentMediaId: e.attachment_media_id,
        createdAt: e.created_at,
        updatedAt: e.updated_at,
      }));

    const historyRows = db
      .prepare(`
        SELECT ssh.*, u.full_name as actor_name
        FROM submission_stage_history ssh
        JOIN users u ON u.id = ssh.actor_user_id
        WHERE ssh.submission_id = ?
        ORDER BY ssh.created_at ASC
      `)
      .all(id) as Array<{
        id: string;
        submission_id: string;
        stage: ResearchStageNumber;
        status: StageStatus;
        actor_user_id: string;
        actor_name: string;
        comments: string;
        decision: string | null;
        document_media_id: string | null;
        created_at: string;
      }>;

    const history: SubmissionStageHistory[] = historyRows.map(h => ({
      id: h.id,
      submissionId: h.submission_id,
      stage: h.stage,
      stageKey: STAGE_KEYS[h.stage],
      status: h.status,
      actorUserId: h.actor_user_id,
      actorName: isAuthorOnly && h.actor_user_id !== u.id ? 'دبیرخانه علمی' : h.actor_name,
      comments: h.comments,
      decision: h.decision,
      documentMediaId: h.document_media_id,
      createdAt: h.created_at,
    }));

    const meetingRows = db
      .prepare('SELECT * FROM scientific_meetings WHERE submission_id = ? ORDER BY created_at DESC')
      .all(id) as Array<{
        id: string;
        submission_id: string;
        scheduled_at: string;
        location_or_link: string;
        agenda: string;
        minutes_summary: string;
        decision: string;
        created_by: string;
        created_at: string;
      }>;

    const meetings: ScientificMeeting[] = meetingRows.map(m => ({
      id: m.id,
      submissionId: m.submission_id,
      scheduledAt: m.scheduled_at,
      locationOrLink: m.location_or_link,
      agenda: m.agenda,
      minutesSummary: m.minutes_summary,
      decision: m.decision,
      createdBy: m.created_by,
      createdAt: m.created_at,
    }));

    const submission: ResearchSubmission = {
      id: row.id,
      projectId: row.project_id,
      projectTitle: row.project_title,
      centerId: row.center_id,
      centerTitle: row.center_title,
      authorUserId: row.author_user_id,
      authorName: row.author_name,
      supervisorUserId: row.supervisor_user_id,
      supervisorName: row.supervisor_name,
      title: row.title,
      abstract: row.abstract,
      keywords: JSON.parse(row.keywords_json) as string[],
      currentStage: row.current_stage,
      stageKey: STAGE_KEYS[row.current_stage],
      stageStatus: row.stage_status,
      manuscriptMediaId: row.manuscript_media_id,
      manuscriptFileName: row.manuscript_file_name ?? null,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      assignments,
      evaluations,
      history,
      meetings,
    };

    res.json({ submission });
  });

  // Stage 1: Submit Research Article/Proposal
  router.post('/submissions', requirePermission(db, 'submitResearch', 'research_submission'), (req: AuthenticatedRequest, res) => {
    const parsed = submissionCreateSchema.safeParse(req.body);
    if (!parsed.success || !req.authUser) {
      res.status(400).json({ error: parsed.success ? 'نامعتبر' : parsed.error.issues[0]?.message });
      return;
    }

    const project = db
      .prepare('SELECT id, center_id, supervisor_user_id, status FROM research_projects WHERE id = ?')
      .get(parsed.data.projectId) as
      | { id: string; center_id: string; supervisor_user_id: string | null; status: string }
      | undefined;

    if (!project || project.status !== 'active') {
      res.status(400).json({ error: 'پروژه سالانه انتخاب‌شده معتبر یا فعال نیست.' });
      return;
    }

    const subId = 'sub-' + crypto.randomUUID();
    const now = new Date().toISOString();
    const d = parsed.data;
    const supervisorId = d.supervisorUserId ?? project.supervisor_user_id ?? null;

    db.exec('BEGIN');
    try {
      db.prepare(`
        INSERT INTO research_submissions (
          id, project_id, center_id, author_user_id, supervisor_user_id, title, abstract,
          keywords_json, current_stage, stage_status, manuscript_media_id, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 'submitted', ?, ?, ?)
      `).run(
        subId,
        project.id,
        project.center_id,
        req.authUser.id,
        supervisorId,
        d.title,
        d.abstract,
        JSON.stringify(d.keywords),
        d.manuscriptMediaId ?? null,
        now,
        now
      );

      db.prepare(`
        INSERT INTO submission_stage_history (id, submission_id, stage, status, actor_user_id, comments, decision, document_media_id, created_at)
        VALUES (?, ?, 1, 'submitted', ?, ?, 'submitted', ?, ?)
      `).run('hist-' + crypto.randomUUID(), subId, req.authUser.id, 'ثبت اولیه مقاله توسط پژوهشگر', d.manuscriptMediaId ?? null, now);

      // Notify research admins
      const admins = db
        .prepare("SELECT DISTINCT user_id FROM user_roles WHERE role_slug IN ('research_admin', 'super_admin')")
        .all() as Array<{ user_id: string }>;
      for (const adm of admins) {
        createNotification(db, {
          userId: adm.user_id,
          eventType: 'submission_created',
          title: 'ثبت مقاله جدید در سامانه پژوهشی',
          message: `مقاله «${d.title}» توسط ${req.authUser.fullName} ثبت شد.`,
          targetType: 'submission',
          targetId: subId,
        });
      }

      recordAuditLog(db, {
        actorUserId: req.authUser.id,
        actorEmail: req.authUser.email,
        actorRoles: req.authUser.roles,
        action: 'create_submission',
        resourceType: 'research_submission',
        resourceId: subId,
        newValueSummary: d.title,
        outcome: 'success',
        ipAddress: req.ip ?? null,
      });

      db.exec('COMMIT');
    } catch {
      db.exec('ROLLBACK');
      res.status(500).json({ error: 'خطا در ثبت پیشنهاد پژوهشی.' });
      return;
    }

    res.status(201).json({ id: subId });
  });

  // Assign Reviewer (research_admin / super_admin only)
  router.post(
    '/submissions/:id/assign-reviewer',
    requirePermission(db, 'manageResearchWorkflow', 'submission_assignment'),
    (req: AuthenticatedRequest, res) => {
      const submissionId = String(req.params.id);
      const parsed = assignReviewerSchema.safeParse(req.body);
      if (!parsed.success || !req.authUser) {
        res.status(400).json({ error: parsed.success ? 'نامعتبر' : parsed.error.issues[0]?.message });
        return;
      }

      const sub = db.prepare('SELECT id, title, author_user_id, current_stage FROM research_submissions WHERE id = ?').get(submissionId) as
        | { id: string; title: string; author_user_id: string; current_stage: number }
        | undefined;
      if (!sub) {
        res.status(404).json({ error: 'پرونده یافت نشد.' });
        return;
      }

      // Prevent assigning the author as their own reviewer (conflict of interest)
      if (parsed.data.reviewerUserId === sub.author_user_id) {
        res.status(400).json({ error: 'نویسنده مقاله نمی‌تواند به عنوان داور همان مقاله منصوب شود.' });
        return;
      }

      const reviewerUser = db.prepare('SELECT id, full_name FROM users WHERE id = ?').get(parsed.data.reviewerUserId) as
        | { id: string; full_name: string }
        | undefined;
      if (!reviewerUser) {
        res.status(404).json({ error: 'داور انتخاب‌شده یافت نشد.' });
        return;
      }

      const assignId = 'asg-' + crypto.randomUUID();
      const now = new Date().toISOString();

      try {
        db.exec('BEGIN');
        db.prepare(`
          INSERT INTO submission_assignments (id, submission_id, reviewer_user_id, evaluation_round, assigned_by, status, assigned_at)
          VALUES (?, ?, ?, ?, ?, 'pending', ?)
        `).run(assignId, submissionId, parsed.data.reviewerUserId, parsed.data.evaluationRound, req.authUser.id, now);

        const nextStage = Math.max(sub.current_stage, parsed.data.evaluationRound + 1);
        db.prepare("UPDATE research_submissions SET current_stage = ?, stage_status = 'in_review', updated_at = ? WHERE id = ?").run(
          nextStage,
          now,
          submissionId
        );

        createNotification(db, {
          userId: parsed.data.reviewerUserId,
          eventType: 'reviewer_assigned',
          title: 'ارجاع پرونده جدید برای داوری',
          message: `مقاله «${sub.title}» برای ارزیابی نوبت ${parsed.data.evaluationRound} به شما ارجاع داده شد.`,
          targetType: 'submission',
          targetId: submissionId,
        });

        recordAuditLog(db, {
          actorUserId: req.authUser.id,
          actorEmail: req.authUser.email,
          actorRoles: req.authUser.roles,
          action: 'assign_reviewer',
          resourceType: 'submission_assignment',
          resourceId: assignId,
          newValueSummary: `round=${parsed.data.evaluationRound}, reviewer=${reviewerUser.full_name}`,
          outcome: 'success',
          ipAddress: req.ip ?? null,
        });

        db.exec('COMMIT');
      } catch {
        db.exec('ROLLBACK');
        res.status(409).json({ error: 'این داور قبلاً برای این نوبت ارزیابی منصوب شده است.' });
        return;
      }

      res.status(201).json({ id: assignId });
    }
  );

  // Submit Evaluation (Assigned Reviewer only)
  router.post('/submissions/:id/evaluations', requireAuth, (req: AuthenticatedRequest, res) => {
    const submissionId = String(req.params.id);
    if (!req.authUser) return;
    if (!req.authUser.permissions.reviewSubmissions) {
      res.status(403).json({ error: 'شما مجوز ثبت گزارش داوری را ندارید.' });
      return;
    }

    const parsed = submitEvaluationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'اطلاعات ارزیابی نامعتبر است.' });
      return;
    }

    const assignment = db
      .prepare('SELECT * FROM submission_assignments WHERE id = ? AND submission_id = ?')
      .get(parsed.data.assignmentId, submissionId) as
      | { id: string; reviewer_user_id: string; evaluation_round: 1 | 2 | 3; status: string }
      | undefined;

    if (!assignment) {
      res.status(404).json({ error: 'حکم داوری معتبر یافت نشد.' });
      return;
    }

    if (assignment.reviewer_user_id !== req.authUser.id && !req.authUser.permissions.manageResearchWorkflow) {
      res.status(403).json({ error: 'این ارزیابی به کاربر دیگری اختصاص دارد.' });
      return;
    }

    const sub = db.prepare('SELECT id, title, author_user_id FROM research_submissions WHERE id = ?').get(submissionId) as {
      id: string;
      title: string;
      author_user_id: string;
    };

    const evalId = 'eval-' + crypto.randomUUID();
    const now = new Date().toISOString();
    const d = parsed.data;

    db.exec('BEGIN');
    try {
      db.prepare(`
        INSERT INTO submission_evaluations (
          id, submission_id, assignment_id, reviewer_user_id, round, score, decision,
          confidential_comments, author_feedback, attachment_media_id, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        evalId,
        submissionId,
        assignment.id,
        req.authUser.id,
        assignment.evaluation_round,
        d.score,
        d.decision,
        d.confidentialComments,
        d.authorFeedback,
        d.attachmentMediaId ?? null,
        now,
        now
      );

      db.prepare("UPDATE submission_assignments SET status = 'completed' WHERE id = ?").run(assignment.id);

      const newStatus: StageStatus =
        d.decision === 'minor_revision' || d.decision === 'major_revision'
          ? 'revision_requested'
          : d.decision === 'reject'
            ? 'rejected'
            : 'in_review';

      db.prepare('UPDATE research_submissions SET stage_status = ?, updated_at = ? WHERE id = ?').run(
        newStatus,
        now,
        submissionId
      );

      db.prepare(`
        INSERT INTO submission_stage_history (id, submission_id, stage, status, actor_user_id, comments, decision, document_media_id, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        'hist-' + crypto.randomUUID(),
        submissionId,
        assignment.evaluation_round + 1,
        newStatus,
        req.authUser.id,
        `ثبت ارزیابی نوبت ${assignment.evaluation_round} با امتیاز ${d.score}`,
        d.decision,
        d.attachmentMediaId ?? null,
        now
      );

      createNotification(db, {
        userId: sub.author_user_id,
        eventType: 'evaluation_completed',
        title: 'تکمیل یکی از مراحل ارزیابی مقاله',
        message: `نتیجه ارزیابی نوبت ${assignment.evaluation_round} برای مقاله «${sub.title}» ثبت شد.`,
        targetType: 'submission',
        targetId: submissionId,
      });

      recordAuditLog(db, {
        actorUserId: req.authUser.id,
        actorEmail: req.authUser.email,
        actorRoles: req.authUser.roles,
        action: 'submit_evaluation',
        resourceType: 'submission_evaluation',
        resourceId: evalId,
        newValueSummary: `round=${assignment.evaluation_round}, decision=${d.decision}`,
        outcome: 'success',
        ipAddress: req.ip ?? null,
      });

      db.exec('COMMIT');
    } catch {
      db.exec('ROLLBACK');
      res.status(500).json({ error: 'خطا در ثبت ارزیابی.' });
      return;
    }

    res.status(201).json({ id: evalId });
  });

  // 7-Stage Workflow State Transition (Research Admin / Super Admin only)
  router.post(
    '/submissions/:id/transition',
    requirePermission(db, 'manageResearchWorkflow', 'research_submission'),
    (req: AuthenticatedRequest, res) => {
      const submissionId = String(req.params.id);
      const parsed = stageTransitionSchema.safeParse(req.body);
      if (!parsed.success || !req.authUser) {
        res.status(400).json({ error: parsed.success ? 'نامعتبر' : parsed.error.issues[0]?.message });
        return;
      }

      const sub = db
        .prepare('SELECT id, title, author_user_id, supervisor_user_id, current_stage FROM research_submissions WHERE id = ?')
        .get(submissionId) as
        | { id: string; title: string; author_user_id: string; supervisor_user_id: string | null; current_stage: number }
        | undefined;

      if (!sub) {
        res.status(404).json({ error: 'پرونده یافت نشد.' });
        return;
      }

      const d = parsed.data;
      const now = new Date().toISOString();

      db.exec('BEGIN');
      try {
        db.prepare('UPDATE research_submissions SET current_stage = ?, stage_status = ?, updated_at = ? WHERE id = ?').run(
          d.targetStage,
          d.status,
          now,
          submissionId
        );

        db.prepare(`
          INSERT INTO submission_stage_history (id, submission_id, stage, status, actor_user_id, comments, decision, document_media_id, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          'hist-' + crypto.randomUUID(),
          submissionId,
          d.targetStage,
          d.status,
          req.authUser.id,
          d.comments,
          d.decision ?? null,
          d.documentMediaId ?? null,
          now
        );

        createNotification(db, {
          userId: sub.author_user_id,
          eventType: 'workflow_transition',
          title: 'تغییر مرحله پرونده پژوهشی',
          message: `مقاله «${sub.title}» به مرحله ${d.targetStage} (${d.status}) منتقل شد.`,
          targetType: 'submission',
          targetId: submissionId,
        });

        if (sub.supervisor_user_id) {
          createNotification(db, {
            userId: sub.supervisor_user_id,
            eventType: 'workflow_transition',
            title: 'بروزرسانی پرونده تحت راهبری',
            message: `پرونده «${sub.title}» به مرحله ${d.targetStage} منتقل شد.`,
            targetType: 'submission',
            targetId: submissionId,
          });
        }

        recordAuditLog(db, {
          actorUserId: req.authUser.id,
          actorEmail: req.authUser.email,
          actorRoles: req.authUser.roles,
          action: 'workflow_transition',
          resourceType: 'research_submission',
          resourceId: submissionId,
          oldValueSummary: `stage=${sub.current_stage}`,
          newValueSummary: `stage=${d.targetStage}, status=${d.status}`,
          outcome: 'success',
          ipAddress: req.ip ?? null,
        });

        db.exec('COMMIT');
      } catch {
        db.exec('ROLLBACK');
        res.status(500).json({ error: 'خطا در انتقال مرحله.' });
        return;
      }

      res.json({ ok: true, currentStage: d.targetStage, stageStatus: d.status });
    }
  );

  // Stage 5: Scientific Meeting Scheduling
  router.post(
    '/submissions/:id/meetings',
    requirePermission(db, 'manageResearchWorkflow', 'scientific_meeting'),
    (req: AuthenticatedRequest, res) => {
      const submissionId = String(req.params.id);
      const parsed = scheduleMeetingSchema.safeParse(req.body);
      if (!parsed.success || !req.authUser) {
        res.status(400).json({ error: parsed.success ? 'نامعتبر' : parsed.error.issues[0]?.message });
        return;
      }

      const sub = db
        .prepare('SELECT id, title, author_user_id, supervisor_user_id FROM research_submissions WHERE id = ?')
        .get(submissionId) as
        | { id: string; title: string; author_user_id: string; supervisor_user_id: string | null }
        | undefined;
      if (!sub) {
        res.status(404).json({ error: 'پرونده یافت نشد.' });
        return;
      }

      const meetingId = 'mtg-' + crypto.randomUUID();
      const now = new Date().toISOString();
      const d = parsed.data;

      db.exec('BEGIN');
      try {
        db.prepare(`
          INSERT INTO scientific_meetings (id, submission_id, scheduled_at, location_or_link, agenda, minutes_summary, decision, created_by, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(meetingId, submissionId, d.scheduledAt, d.locationOrLink, d.agenda, d.minutesSummary ?? '', d.decision ?? '', req.authUser.id, now);

        db.prepare("UPDATE research_submissions SET current_stage = 5, stage_status = 'scheduled', updated_at = ? WHERE id = ?").run(
          now,
          submissionId
        );

        db.prepare(`
          INSERT INTO submission_stage_history (id, submission_id, stage, status, actor_user_id, comments, decision, document_media_id, created_at)
          VALUES (?, ?, 5, 'scheduled', ?, ?, ?, NULL, ?)
        `).run('hist-' + crypto.randomUUID(), submissionId, req.authUser.id, `زمان‌بندی نشست علمی: ${d.scheduledAt}`, d.decision ?? null, now);

        createNotification(db, {
          userId: sub.author_user_id,
          eventType: 'meeting_scheduled',
          title: 'زمان‌بندی نشست علمی مقاله',
          message: `نشست علمی برای مقاله «${sub.title}» در تاریخ ${d.scheduledAt} (${d.locationOrLink}) تنظیم شد.`,
          targetType: 'submission',
          targetId: submissionId,
        });

        recordAuditLog(db, {
          actorUserId: req.authUser.id,
          actorEmail: req.authUser.email,
          actorRoles: req.authUser.roles,
          action: 'schedule_scientific_meeting',
          resourceType: 'scientific_meeting',
          resourceId: meetingId,
          newValueSummary: d.scheduledAt,
          outcome: 'success',
          ipAddress: req.ip ?? null,
        });

        db.exec('COMMIT');
      } catch {
        db.exec('ROLLBACK');
        res.status(500).json({ error: 'خطا در ثبت نشست علمی.' });
        return;
      }

      res.status(201).json({ id: meetingId });
    }
  );

  // Notifications
  router.get('/notifications', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.authUser) return;
    const rows = db
      .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50')
      .all(req.authUser.id) as Array<{
        id: string;
        user_id: string;
        event_type: string;
        title: string;
        message: string;
        target_type: string | null;
        target_id: string | null;
        is_read: number;
        created_at: string;
      }>;

    const notifications: NotificationItem[] = rows.map(r => ({
      id: r.id,
      userId: r.user_id,
      eventType: r.event_type,
      title: r.title,
      message: r.message,
      targetType: r.target_type,
      targetId: r.target_id,
      isRead: Boolean(r.is_read),
      createdAt: r.created_at,
    }));

    res.json({ notifications });
  });

  router.patch('/notifications/:id/read', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.authUser) return;
    db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(String(req.params.id), req.authUser.id);
    res.json({ ok: true });
  });

  router.post('/notifications/read-all', requireAuth, (req: AuthenticatedRequest, res) => {
    if (!req.authUser) return;
    db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.authUser.id);
    res.json({ ok: true });
  });

  return router;
}
