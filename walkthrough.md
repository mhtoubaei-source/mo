# Security Summary

**Reviewed Files**: 42
**Issues Resolved**: 8

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Browser-Only Persistence & Auth State | `src/services/api.ts` | 1-11 | Institutional records, roles, and audit logs previously lived exclusively in client-side `localStorage` with zero server enforcement. | Critical | Fixed | Replaced `localStorage` persistence with Express + relational `node:sqlite` (`server/db.ts`) and kept session Bearer tokens strictly in JS memory (`inMemoryAuthToken`). |
| Unauthenticated / Client-Side Role Switching | `server/routes/auth.ts` | 44-197 | Users could switch roles in the browser without password authentication or server-verified sessions. | Critical | Fixed | Implemented scrypt-hashed passwords (`server/security.ts`), SHA-256 session tokens in DB, first-run lockable `super_admin` bootstrap, and least-privilege self-registration (`researcher` only). |
| Privilege Escalation & Self-Role Grant | `server/routes/admin.ts` | 61-108 | No server guard prevented a user from modifying their own roles or escalating to `super_admin`/`system_admin`. | Critical | Fixed | Enforced `requirePermission` on admin endpoints, blocked `targetUserId === req.authUser.id` self-modification with 403 + audit log, and restricted `super_admin`/`system_admin` mutations exclusively to `super_admin`. |
| Content Manager Access to Confidential Research Media | `server/routes/media.ts` | 70-101 | `canAccessPrivateMedia` previously allowed users with `manageMedia` (CMS editors) to download private research manuscripts. | High | Fixed | Removed `manageMedia` from `canAccessPrivateMedia`; private files now restrict downloads strictly to `super_admin`, `research_admin`, the uploader, or the submission's linked author/supervisor/assigned reviewer. |
| Spoofed File Uploads & Path Traversal | `server/security.ts` | 114-179 | Uploads previously relied on browser metadata or fake Data URLs without binary verification or storage confinement. | High | Fixed | Added `validateUploadedFileBytes` (magic-byte checks for JPG/PNG/WEBP/PDF, explicitly blocking SVG/HTML/JS/executables), UUID filenames, and `resolveSafeStoragePath` directory confinement. |
| Blind Review & Confidential Evaluation Leak | `server/routes/research.ts` | 340-398 | Without server-side response filtering, authors could inspect reviewer identities and confidential committee notes. | High | Fixed | Stripped `reviewerUserId`, anonymized `reviewerName`, omitted `confidentialComments`, and hid pending assignment lists when responding to author-only requests. |
| Hidden Public Email Exposure | `server/routes/cms.ts` | 100-180 | Public profile data could expose email addresses even when `showEmail` was set to `false`. | Medium | Fixed | Filtered `email` to empty string on `/api/public/site` whenever `show_email` is `0`. |
| Unvalidated URLs (`javascript:`/`data:`) & Dialogs | `src/lib/validation.ts` | 5-15 | Unsafe URL schemes and blocking `window.alert`/`window.confirm` calls existed in CMS editors. | Medium | Fixed | Restricted `safeUrlSchema` to `http://`, `https://`, or safe relative `/` paths and replaced native dialogs with accessible React `ToastProvider` + `ConfirmDialog`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Password Hashing & Session Tokens | `server/security.ts` | Uses Node `crypto.scryptSync` with random 16-byte salt and `crypto.timingSafeEqual`; stores only SHA-256 hashes of session and reset tokens in `sessions` and `password_resets`. |
| Login Rate Limiting & Account Lockout | `server/routes/auth.ts` | Applies IP rate limiting (`createRateLimiter`) and locks accounts for 15 minutes after 5 failed password attempts while recording failed logins in `audit_logs`. |
| Role & Permission Matrix | `server/middleware.ts` | Recomputes permissions server-side from database `user_roles` on every request; denies `content_manager` access to `/api/research/submissions` and `/api/admin/users`. |
| Private File Downloads | `server/routes/media.ts` | Separates `storage/public` and `storage/private`, issues HMAC-SHA256 300-second signed tokens (`signDownloadToken`/`verifyDownloadToken`), and sends `X-Content-Type-Options: nosniff`. |
| Security HTTP Headers | `server/security.ts` | Applies CSP (`object-src 'none'`, `base-uri 'self'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy` on all responses. |
| Parameterized Database Access | `server/db.ts`, `server/routes/*.ts` | Executes all SQL queries with positional bound parameters (`?`) and wraps multi-step mutations in `BEGIN`/`COMMIT` transactions. |
| Supabase Row Level Security Artifacts | `supabase/migrations/002_rls_and_storage.sql` | Provides RLS policies and private/public storage bucket rules ready for Supabase PostgreSQL deployment once project credentials are supplied. |

---

## PoC Verification

### 1. Privilege Separation: Content Manager Accessing Private Research Manuscript

#### Summary
| Field | Value |
|---|---|
| Issue Type | Cross-Role Confidential File Access |
| Impact | High |
| Affected File | `server/routes/media.ts:70-101` |
| Test Scenario | Authenticated `content_manager` requests `GET /api/media/private/:id` for a PDF manuscript uploaded by a researcher (`tests/portal.test.ts` Test 5). |

#### How It Was Fixed
`canAccessPrivateMedia` previously checked `user.permissions.manageMedia`, which inadvertently allowed CMS editors to pass private media download checks. Removing `manageMedia` restricts private media exclusively to research workflow administrators, `super_admin`, the uploader, or assigned submission participants.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `GET /api/media/private/:id` reaches `requireAuth` (`server/routes/media.ts:294`) | Token resolves `content_manager` session (`manageMedia: true`, `manageResearchWorkflow: false`). |
| 2 | Handler loads `media_assets` row with `is_private = 1` and invokes `canAccessPrivateMedia` (`server/routes/media.ts:302`) | `manageResearchWorkflow` is false, `super_admin` is false, `uploader_id !== user.id`, and no linked submission assignment matches (`server/routes/media.ts:70-100`). |
| 3 | Authorization guard returns HTTP `403` | **Handled Safely** (verified by `tests/portal.test.ts` Test 5). |

### 2. Spoofed Image Upload Carrying Script Payload

#### Summary
| Field | Value |
|---|---|
| Issue Type | Malicious File Upload / MIME Spoofing |
| Impact | High |
| Affected File | `server/security.ts:114-169`, `server/routes/media.ts:161-177` |
| Test Scenario | Authenticated `content_manager` uploads `evil.png` with `Content-Type: image/png` whose payload is `<script>alert(1)</script>` (`tests/portal.test.ts` Test 5). |

#### How It Was Fixed
`validateUploadedFileBytes` inspects the raw uploaded buffer magic bytes rather than trusting the filename extension or browser `Content-Type` header, and blocks dangerous extensions outright.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `POST /api/media/upload` buffers file in memory via `multer` (`server/routes/media.ts:118`) | File buffer arrives at upload handler. |
| 2 | `validateUploadedFileBytes(file.buffer, 'evil.png')` checks PNG magic header `89 50 4E 47 0D 0A 1A 0A` (`server/security.ts:131-146`) | Payload starts with `<script`, fails all binary signatures, returns `null`. |
| 3 | Handler logs `upload_rejected_invalid_type` to `audit_logs` and returns HTTP `400` (`server/routes/media.ts:162-176`) | **Handled Safely** (verified by `tests/portal.test.ts` Test 5). |

### 3. Self-Role Modification & Registration Role Tampering

#### Summary
| Field | Value |
|---|---|
| Issue Type | Broken Access Control / Privilege Escalation |
| Impact | Critical |
| Affected File | `server/routes/auth.ts:151-155`, `server/routes/admin.ts:68-108` |
| Test Scenario | Register request includes `"roles": ["super_admin"]`, and authenticated `super_admin` / `researcher` sends `POST /api/admin/users/:ownId/roles` (`tests/portal.test.ts` Tests 2 & 3). |

#### How It Was Fixed
Public registration parses only `{ fullName, email, password }` via `registerSchema` and unconditionally inserts `'researcher'`. Role mutation endpoints forbid modifying one's own roles (`targetUserId === req.authUser.id`) and require `super_admin` to grant or revoke privileged admin roles.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `POST /api/auth/register` validates payload with `registerSchema` and ignores extra `roles` array (`server/routes/auth.ts:125,151`) | Only `researcher` role is written to `user_roles`. |
| 2 | `POST /api/admin/users/:id/roles` executes `requirePermission(db, 'manageUsersAndRoles', 'user_role')` (`server/routes/admin.ts:61`) | Researcher request is blocked with `403` and logged; `super_admin` targeting self hits `targetUserId === req.authUser.id` (`server/routes/admin.ts:69`) and returns `403`. |
| 3 | Final result | **Handled Safely** (verified by `tests/portal.test.ts` Tests 2 & 3). |

### 4. Blind Review Confidential Note Stripping

#### Summary
| Field | Value |
|---|---|
| Issue Type | Confidential Research Data Exposure |
| Impact | High |
| Affected File | `server/routes/research.ts:340-397` |
| Test Scenario | Author requests `GET /api/research/submissions/:id` after a reviewer submits an evaluation with `confidentialComments` (`tests/portal.test.ts` Test 6). |

#### How It Was Fixed
When `isAuthorOnly` is true (`row.author_user_id === u.id && !isAdminOrSupervisor`), the server removes `confidentialComments`, removes `reviewerUserId`, replaces `reviewerName` with an anonymized round label, and omits raw assignment records.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `GET /api/research/submissions/:id` verifies session and ownership (`server/routes/research.ts:300-319`) | Author is permitted to view submission; `isAuthorOnly` evaluates to `true`. |
| 2 | Evaluation mapper executes `isAuthorOnly ? undefined : e.confidential_comments` and `isAuthorOnly ? undefined : e.reviewer_user_id` (`server/routes/research.ts:387-393`) | Reviewer identity and confidential committee notes are stripped before JSON serialization. |
| 3 | Author receives only `authorFeedback`, score, and anonymized label; `research_admin` receives full record | **Handled Safely** (verified by `tests/portal.test.ts` Test 6). |
