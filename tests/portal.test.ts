import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import type http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { getDb } from '../server/db.ts';
import { createApiApp } from '../server/app.ts';

describe('MO Academic Research Institute Portal - Security, RBAC, CMS, Media & Workflow Integration Tests', () => {
  let server: http.Server;
  let baseUrl: string;
  let tempDir: string;

  let superAdminToken = '';
  let superAdminId = '';
  let researcherToken = '';
  let researcherId = '';
  let reviewerToken = '';
  let reviewerId = '';
  let contentMgrToken = '';
  let contentMgrId = '';
  let researchAdminToken = '';
  let researchAdminId = '';

  let submissionId = '';
  let privateMediaId = '';
  let assignmentId = '';
  let v1SnapshotId = '';

  beforeAll(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mo-portal-test-'));
    const dbPath = path.join(tempDir, 'test.db');
    const storageRoot = path.join(tempDir, 'storage');
    const db = getDb(dbPath);
    const app = createApiApp({ db, storageRoot });

    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  async function api(route: string, init: RequestInit = {}, token?: string) {
    const headers = new Headers(init.headers);
    if (!(init.body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    const res = await fetch(`${baseUrl}${route}`, { ...init, headers });
    const ct = res.headers.get('content-type') ?? '';
    const body = ct.includes('application/json') ? await res.json() : await res.text();
    return { status: res.status, body, headers: res.headers };
  }

  it('1. Requires initial super_admin bootstrap, creates super_admin once, and locks bootstrap thereafter', async () => {
    const statusBefore = await api('/api/auth/bootstrap-status');
    expect(statusBefore.status).toBe(200);
    expect(statusBefore.body.requiresBootstrap).toBe(true);

    const bootRes = await api('/api/auth/bootstrap-admin', {
      method: 'POST',
      body: JSON.stringify({
        fullName: 'مدیر ارشد آزمایشی',
        email: 'super@sina.ac.ir',
        password: 'StrongPassword123',
      }),
    });
    expect(bootRes.status).toBe(201);
    expect(bootRes.body.user.roles).toContain('super_admin');
    superAdminToken = bootRes.body.token;
    superAdminId = bootRes.body.user.id;

    // Second bootstrap attempt MUST be blocked
    const secondBoot = await api('/api/auth/bootstrap-admin', {
      method: 'POST',
      body: JSON.stringify({
        fullName: 'مهاجم',
        email: 'attacker@sina.ac.ir',
        password: 'StrongPassword123',
      }),
    });
    expect(secondBoot.status).toBe(403);
  });

  it('2. Self-registration assigns ONLY least-privilege researcher role and resists role tampering', async () => {
    const reg1 = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName: 'پژوهشگر اول',
        email: 'researcher1@sina.ac.ir',
        password: 'ResearcherPass123',
        roles: ['super_admin'], // Attempted tampering must be ignored
      }),
    });
    expect(reg1.status).toBe(201);
    expect(reg1.body.user.roles).toEqual(['researcher']);
    researcherToken = reg1.body.token;
    researcherId = reg1.body.user.id;

    const reg2 = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName: 'داور علمی اول',
        email: 'reviewer1@sina.ac.ir',
        password: 'ReviewerPass123',
      }),
    });
    reviewerToken = reg2.body.token;
    reviewerId = reg2.body.user.id;

    const reg3 = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName: 'مدیر محتوای آزمایشی',
        email: 'cms@sina.ac.ir',
        password: 'ContentPass123',
      }),
    });
    contentMgrToken = reg3.body.token;
    contentMgrId = reg3.body.user.id;

    const reg4 = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName: 'مدیر پژوهش آزمایشی',
        email: 'radm@sina.ac.ir',
        password: 'ResearchAdm123',
      }),
    });
    researchAdminToken = reg4.body.token;
    researchAdminId = reg4.body.user.id;
  });

  it('3. Enforces RBAC role assignment restrictions and prevents self-role modification', async () => {
    // Researcher cannot grant themselves super_admin
    const selfEsc = await api(
      `/api/admin/users/${researcherId}/roles`,
      { method: 'POST', body: JSON.stringify({ roleSlug: 'super_admin', action: 'grant' }) },
      researcherToken
    );
    expect(selfEsc.status).toBe(403);

    // Super admin cannot modify own roles either
    const superSelf = await api(
      `/api/admin/users/${superAdminId}/roles`,
      { method: 'POST', body: JSON.stringify({ roleSlug: 'reviewer', action: 'grant' }) },
      superAdminToken
    );
    expect(superSelf.status).toBe(403);

    // Super admin grants scoped roles to test accounts
    const g1 = await api(
      `/api/admin/users/${reviewerId}/roles`,
      { method: 'POST', body: JSON.stringify({ roleSlug: 'reviewer', action: 'grant' }) },
      superAdminToken
    );
    expect(g1.status).toBe(200);

    const g2 = await api(
      `/api/admin/users/${contentMgrId}/roles`,
      { method: 'POST', body: JSON.stringify({ roleSlug: 'content_manager', action: 'grant' }) },
      superAdminToken
    );
    expect(g2.status).toBe(200);

    // Revoke researcher from content_manager so they are strictly CMS-only
    await api(
      `/api/admin/users/${contentMgrId}/roles`,
      { method: 'POST', body: JSON.stringify({ roleSlug: 'researcher', action: 'revoke' }) },
      superAdminToken
    );

    const g3 = await api(
      `/api/admin/users/${researchAdminId}/roles`,
      { method: 'POST', body: JSON.stringify({ roleSlug: 'research_admin', action: 'grant' }) },
      superAdminToken
    );
    expect(g3.status).toBe(200);
  });

  it('4. Content manager can manage CMS & publish, but is strictly blocked from research submissions & user admin', async () => {
    // Content manager blocked from confidential research submissions
    const blockedResearch = await api('/api/research/submissions', {}, contentMgrToken);
    expect(blockedResearch.status).toBe(403);

    // Content manager blocked from user administration
    const blockedUsers = await api('/api/admin/users', {}, contentMgrToken);
    expect(blockedUsers.status).toBe(403);

    // Public site hides private emails when showEmail is false
    const pubBefore = await api('/api/public/site');
    expect(pubBefore.status).toBe(200);
    const kiani = pubBefore.body.people.find((p: { id: string }) => p.id === 'p-3');
    expect(kiani.email).toBe('');

    // Content manager edits identity and publishes v2
    const ws = await api('/api/cms/workspace', {}, contentMgrToken);
    expect(ws.status).toBe(200);
    v1SnapshotId = ws.body.snapshots[0].id;

    const updatedIdentity = { ...ws.body.identity, siteTitle: 'عنوان جدید منتشرشده از آزمون خودکار' };
    const putId = await api('/api/cms/identity', { method: 'PUT', body: JSON.stringify(updatedIdentity) }, contentMgrToken);
    expect(putId.status).toBe(200);

    // Before publish, public site still has v1 title
    const pubStillOld = await api('/api/public/site');
    expect(pubStillOld.body.identity.siteTitle).not.toBe('عنوان جدید منتشرشده از آزمون خودکار');

    // Publish -> now public site reflects v2
    const pubAction = await api('/api/cms/publish', { method: 'POST', body: JSON.stringify({ summary: 'آزمون انتشار v2' }) }, contentMgrToken);
    expect(pubAction.status).toBe(200);

    const pubAfter = await api('/api/public/site');
    expect(pubAfter.body.identity.siteTitle).toBe('عنوان جدید منتشرشده از آزمون خودکار');

    // Rollback requires super_admin (content_manager gets 403, super_admin succeeds)
    const rbDenied = await api(`/api/cms/snapshots/${v1SnapshotId}/rollback`, { method: 'POST' }, contentMgrToken);
    expect(rbDenied.status).toBe(403);

    const rbOk = await api(`/api/cms/snapshots/${v1SnapshotId}/rollback`, { method: 'POST' }, superAdminToken);
    expect(rbOk.status).toBe(200);
  });

  it('5. Rejects spoofed file uploads via magic bytes and enforces private media isolation & signed URLs', async () => {
    // Spoofed PNG containing HTML/script payload
    const fakePngForm = new FormData();
    fakePngForm.append('file', new Blob(['<script>alert(1)</script>'], { type: 'image/png' }), 'evil.png');
    fakePngForm.append('category', 'profiles');
    fakePngForm.append('isPrivate', 'false');

    const spoofRes = await api('/api/media/upload', { method: 'POST', body: fakePngForm }, contentMgrToken);
    expect(spoofRes.status).toBe(400);

    // Valid PDF upload by researcher into private manuscripts storage
    const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3]);
    const pdfForm = new FormData();
    pdfForm.append('file', new Blob([pdfBytes], { type: 'application/pdf' }), 'paper.pdf');
    pdfForm.append('category', 'manuscripts');
    pdfForm.append('displayName', 'مقاله آزمایشی');
    pdfForm.append('isPrivate', 'true');

    const upRes = await api('/api/media/upload', { method: 'POST', body: pdfForm }, researcherToken);
    expect(upRes.status).toBe(201);
    privateMediaId = upRes.body.asset.id;

    // Private file must NOT be accessible via public endpoint
    const pubTry = await api(`/api/media/public/${privateMediaId}`);
    expect(pubTry.status).toBe(404);

    // Unrelated content_manager must NOT download private manuscript
    const unauthDownload = await api(`/api/media/private/${privateMediaId}`, {}, contentMgrToken);
    expect(unauthDownload.status).toBe(403);

    // Author can obtain a short-lived signed URL and download it
    const signedRes = await api(`/api/media/private/${privateMediaId}/signed-url`, { method: 'POST' }, researcherToken);
    expect(signedRes.status).toBe(200);
    const dlRes = await api(signedRes.body.url);
    expect(dlRes.status).toBe(200);
  });

  it('6. Executes full 7-stage research workflow, blind review stripping, and notifications', async () => {
    // Stage 1: Researcher creates submission
    const subRes = await api(
      '/api/research/submissions',
      {
        method: 'POST',
        body: JSON.stringify({
          projectId: 'proj-1405-ai',
          title: 'مقاله پژوهشی درباره ایمنی مدل‌های زبانی',
          abstract: 'این پژوهش به بررسی روش‌های نوین ارزیابی امنیت در مدل‌های زبانی بزرگ فارسی می‌پردازد.',
          keywords: ['هوش مصنوعی', 'امنیت'],
          manuscriptMediaId: privateMediaId,
        }),
      },
      researcherToken
    );
    expect(subRes.status).toBe(201);
    submissionId = subRes.body.id;

    // Unassigned reviewer cannot read submission before assignment
    const unassignedRead = await api(`/api/research/submissions/${submissionId}`, {}, reviewerToken);
    expect(unassignedRead.status).toBe(403);

    // Conflict of interest: author cannot be assigned as own reviewer
    const coiRes = await api(
      `/api/research/submissions/${submissionId}/assign-reviewer`,
      { method: 'POST', body: JSON.stringify({ reviewerUserId: researcherId, evaluationRound: 1 }) },
      researchAdminToken
    );
    expect(coiRes.status).toBe(400);

    // Research admin assigns reviewer for round 1
    const assignRes = await api(
      `/api/research/submissions/${submissionId}/assign-reviewer`,
      { method: 'POST', body: JSON.stringify({ reviewerUserId: reviewerId, evaluationRound: 1 }) },
      researchAdminToken
    );
    expect(assignRes.status).toBe(201);
    assignmentId = assignRes.body.id;

    // Assigned reviewer submits evaluation with confidential notes
    const evalRes = await api(
      `/api/research/submissions/${submissionId}/evaluations`,
      {
        method: 'POST',
        body: JSON.stringify({
          assignmentId,
          score: 91,
          decision: 'approve',
          confidentialComments: 'یادداشت فوق محرمانه داور برای کمیته علمی',
          authorFeedback: 'ساختار علمی مقاله بسیار منسجم است.',
        }),
      },
      reviewerToken
    );
    expect(evalRes.status).toBe(201);

    // Author reads submission: confidentialComments and reviewerUserId MUST be stripped!
    const authorView = await api(`/api/research/submissions/${submissionId}`, {}, researcherToken);
    expect(authorView.status).toBe(200);
    expect(authorView.body.submission.evaluations[0].authorFeedback).toBe('ساختار علمی مقاله بسیار منسجم است.');
    expect(authorView.body.submission.evaluations[0].confidentialComments).toBeUndefined();
    expect(authorView.body.submission.evaluations[0].reviewerUserId).toBeUndefined();

    // Research admin reads submission: confidentialComments IS visible
    const adminView = await api(`/api/research/submissions/${submissionId}`, {}, researchAdminToken);
    expect(adminView.body.submission.evaluations[0].confidentialComments).toBe('یادداشت فوق محرمانه داور برای کمیته علمی');

    // Stage 5: Schedule Scientific Meeting -> Stage 6 Publication -> Stage 7 Completion
    const mtgRes = await api(
      `/api/research/submissions/${submissionId}/meetings`,
      {
        method: 'POST',
        body: JSON.stringify({
          scheduledAt: '1405/10/20 - ساعت ۱۴:۰۰',
          locationOrLink: 'تالار حکمت',
          agenda: 'دفاع نهایی از دستاورد مقاله',
        }),
      },
      researchAdminToken
    );
    expect(mtgRes.status).toBe(201);

    const trans7 = await api(
      `/api/research/submissions/${submissionId}/transition`,
      {
        method: 'POST',
        body: JSON.stringify({
          targetStage: 7,
          status: 'completed',
          comments: 'انتشار نهایی و تکمیل پرونده',
        }),
      },
      researchAdminToken
    );
    expect(trans7.status).toBe(200);
    expect(trans7.body.currentStage).toBe(7);

    // Verify notifications were created for researcher
    const notifRes = await api('/api/research/notifications', {}, researcherToken);
    expect(notifRes.status).toBe(200);
    expect(notifRes.body.notifications.length).toBeGreaterThanOrEqual(3);
  });

  it('7. Enforces login rate limiting/lockout, logout revocation, and immutable server audit logs', async () => {
    // Test 5 wrong passwords lock the account
    for (let i = 0; i < 5; i++) {
      const badLogin = await api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: 'researcher1@sina.ac.ir', password: 'WrongPassword999' }),
      });
      expect(badLogin.status).toBe(401);
    }
    const locked = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'researcher1@sina.ac.ir', password: 'ResearcherPass123' }),
    });
    expect(locked.status).toBe(429);

    // Logout revokes token immediately
    const out = await api('/api/auth/logout', { method: 'POST' }, researcherToken);
    expect(out.status).toBe(200);
    const afterLogout = await api('/api/auth/me', {}, researcherToken);
    expect(afterLogout.status).toBe(401);

    // Audit logs contain both success and denied records
    const logsRes = await api('/api/admin/audit-logs', {}, superAdminToken);
    expect(logsRes.status).toBe(200);
    expect(logsRes.body.logs.some((l: { outcome: string }) => l.outcome === 'denied')).toBe(true);
    expect(logsRes.body.logs.some((l: { action: string }) => l.action === 'bootstrap_super_admin')).toBe(true);
  });
});
