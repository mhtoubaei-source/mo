import { z } from 'zod';

export function isSafeHttpOrRelativeUrl(val: string): boolean {
  if (!val) return true;
  if (val.startsWith('/')) return !val.startsWith('//');
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const safeUrlSchema = z
  .string()
  .trim()
  .max(2000)
  .refine(isSafeHttpOrRelativeUrl, { message: 'آدرس اینترنتی معتبر و امن نیست (فقط http/https یا مسیر نسبی مجاز است).' });

export const passwordPolicySchema = z
  .string()
  .min(10, 'رمز عبور باید حداقل ۱۰ کاراکتر باشد.')
  .max(128, 'رمز عبور بیش از حد طولانی است.')
  .regex(/[A-Z]/, 'رمز عبور باید حداقل یک حرف بزرگ انگلیسی داشته باشد.')
  .regex(/[a-z]/, 'رمز عبور باید حداقل یک حرف کوچک انگلیسی داشته باشد.')
  .regex(/[0-9]/, 'رمز عبور باید حداقل یک عدد داشته باشد.');

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'نام و نام خانوادگی الزامی است.').max(120),
  email: z.string().trim().email('ایمیل معتبر نیست.').max(255).toLowerCase(),
  password: passwordPolicySchema,
});

export const bootstrapAdminSchema = registerSchema.extend({
  passcode: z.string().trim().optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('ایمیل معتبر نیست.').max(255).toLowerCase(),
  password: z.string().min(1, 'رمز عبور الزامی است.').max(128),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('ایمیل معتبر نیست.').max(255).toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(16, 'توکن بازیابی نامعتبر است.').max(256),
  newPassword: passwordPolicySchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'رمز عبور فعلی الزامی است.'),
  newPassword: passwordPolicySchema,
});

export const identitySchema = z.object({
  fullName: z.string().trim().min(2).max(200),
  shortName: z.string().trim().min(2).max(100),
  siteTitle: z.string().trim().min(2).max(200),
  siteSubtitle: z.string().trim().max(300),
  logoUrl: safeUrlSchema,
  logoDarkUrl: safeUrlSchema,
  faviconUrl: safeUrlSchema,
  headerImageUrl: safeUrlSchema,
  introduction: z.string().trim().max(5000),
  contactAddress: z.string().trim().max(500),
  officialEmail: z.string().trim().email().max(255),
  phoneNumber: z.string().trim().max(50),
  socialLinks: z.object({
    telegram: safeUrlSchema.optional(),
    linkedin: safeUrlSchema.optional(),
    twitter: safeUrlSchema.optional(),
    researchgate: safeUrlSchema.optional(),
    github: safeUrlSchema.optional(),
  }),
  footerText: z.string().trim().max(1000),
  copyrightText: z.string().trim().max(300),
});

export const personCategorySchema = z.enum([
  'directors',
  'faculty',
  'supervisors',
  'evaluators',
  'researchers',
  'core_members',
  'research_assistants',
]);

export const personSchema = z.object({
  fullName: z.string().trim().min(2, 'نام فرد الزامی است.').max(160),
  avatarUrl: safeUrlSchema,
  academicTitle: z.string().trim().max(200),
  organizationalRole: z.string().trim().max(200),
  specialty: z.string().trim().max(200),
  researchInterests: z.array(z.string().trim().min(1).max(100)).max(20),
  shortBio: z.string().trim().max(2000),
  cvSummary: z.string().trim().max(4000),
  email: z.string().trim().email('ایمیل معتبر نیست.').max(255).or(z.literal('')),
  showEmail: z.boolean(),
  academicPageUrl: safeUrlSchema.optional().or(z.literal('')),
  researchCenterIds: z.array(z.string().trim().min(1)).max(20),
  category: personCategorySchema,
  isActive: z.boolean(),
  displayOrder: z.number().int().min(0).max(10000),
});

export const siteSectionPatchSchema = z.object({
  isEnabled: z.boolean().optional(),
  title: z.string().trim().min(1).max(200).optional(),
  subtitle: z.string().trim().max(300).optional(),
  description: z.string().trim().max(2000).optional(),
  imageUrl: safeUrlSchema.optional(),
  displayOrder: z.number().int().min(0).max(1000).optional(),
  itemCount: z.number().int().min(1).max(100).optional(),
  readMoreLink: safeUrlSchema.optional(),
  textContent: z.string().trim().max(5000).optional(),
  targetAudience: z.enum(['all', 'researchers', 'students', 'guests']).optional(),
});

export const homepageSchema = z.object({
  headline: z.string().trim().min(2).max(300),
  subheadline: z.string().trim().max(1000),
  backgroundImageUrl: safeUrlSchema,
  ctaText: z.string().trim().min(1).max(100),
  ctaLink: safeUrlSchema,
  enableGlobalSearch: z.boolean(),
  sectionOrder: z.array(z.string().trim().min(1)).max(50),
  featuredResearchCenterIds: z.array(z.string().trim()).max(20),
  featuredArticleIds: z.array(z.string().trim()).max(20),
  featuredPeopleIds: z.array(z.string().trim()).max(20),
  activeCallId: z.string().trim().max(100),
});

export const menuSchema = z.object({
  id: z.string().trim().optional(),
  title: z.string().trim().min(1, 'عنوان منو الزامی است.').max(120),
  path: safeUrlSchema,
  isEnabled: z.boolean(),
  displayOrder: z.number().int().min(0).max(1000),
  parentId: z.string().trim().nullable().optional(),
  isExternal: z.boolean(),
  targetGroup: z.enum(['public', 'user_panel', 'both']),
});

export const announcementSchema = z.object({
  id: z.string().trim().optional(),
  type: z.enum(['announcement', 'call']),
  title: z.string().trim().min(2, 'عنوان الزامی است.').max(300),
  content: z.string().trim().min(2, 'متن الزامی است.').max(10000),
  imageUrl: safeUrlSchema.optional().or(z.literal('')),
  attachmentMediaId: z.string().trim().nullable().optional(),
  startDate: z.string().trim().min(4).max(40),
  endDate: z.string().trim().min(4).max(40),
  status: z.enum(['draft', 'published', 'scheduled', 'archived']),
  isActiveCall: z.boolean().optional(),
});

export const appearanceSchema = z.object({
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'کد رنگ اصلی معتبر نیست.'),
  secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'کد رنگ ثانویه معتبر نیست.'),
  fontFamily: z.enum(['Vazirmatn', 'Sahel', 'Shabnam']),
  visibleSections: z.record(z.string(), z.boolean()),
  seoTitle: z.string().trim().min(2).max(200),
  seoDescription: z.string().trim().max(500),
  ogImage: safeUrlSchema,
});

export const researchCenterSchema = z.object({
  title: z.string().trim().min(2).max(200),
  code: z.string().trim().min(2).max(30).regex(/^[A-Za-z0-9_-]+$/),
  description: z.string().trim().max(3000),
  imageUrl: safeUrlSchema,
  leadId: z.string().trim().nullable().optional(),
  isActive: z.boolean().optional(),
});

export const researchProjectSchema = z.object({
  centerId: z.string().trim().min(1),
  fiscalYear: z.string().trim().min(4).max(20),
  title: z.string().trim().min(3).max(250),
  description: z.string().trim().max(3000),
  supervisorUserId: z.string().trim().nullable().optional(),
  status: z.enum(['active', 'closed', 'archived']).optional(),
});

export const submissionCreateSchema = z.object({
  projectId: z.string().trim().min(1, 'انتخاب پروژه سالانه الزامی است.'),
  title: z.string().trim().min(4, 'عنوان مقاله باید حداقل ۴ کاراکتر باشد.').max(300),
  abstract: z.string().trim().min(20, 'چکیده باید حداقل ۲۰ کاراکتر باشد.').max(8000),
  keywords: z.array(z.string().trim().min(1).max(60)).min(1, 'حداقل یک کلیدواژه وارد کنید.').max(15),
  supervisorUserId: z.string().trim().nullable().optional(),
  manuscriptMediaId: z.string().trim().nullable().optional(),
});

export const assignReviewerSchema = z.object({
  reviewerUserId: z.string().trim().min(1),
  evaluationRound: z.union([z.literal(1), z.literal(2), z.literal(3)]),
});

export const submitEvaluationSchema = z.object({
  assignmentId: z.string().trim().min(1),
  score: z.number().int().min(0).max(100),
  decision: z.enum(['approve', 'minor_revision', 'major_revision', 'reject']),
  confidentialComments: z.string().trim().max(5000),
  authorFeedback: z.string().trim().min(5, 'بازخورد قابل ارائه به پژوهشگر الزامی است.').max(5000),
  attachmentMediaId: z.string().trim().nullable().optional(),
});

export const stageTransitionSchema = z.object({
  targetStage: z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
    z.literal(6),
    z.literal(7),
  ]),
  status: z.enum([
    'submitted',
    'in_review',
    'revision_requested',
    'approved',
    'rejected',
    'scheduled',
    'published',
    'completed',
  ]),
  comments: z.string().trim().min(2, 'توضیحات تغییر مرحله الزامی است.').max(3000),
  decision: z.string().trim().max(200).nullable().optional(),
  documentMediaId: z.string().trim().nullable().optional(),
});

export const scheduleMeetingSchema = z.object({
  scheduledAt: z.string().trim().min(4).max(60),
  locationOrLink: z.string().trim().min(2).max(300),
  agenda: z.string().trim().min(4).max(3000),
  minutesSummary: z.string().trim().max(5000).optional(),
  decision: z.string().trim().max(500).optional(),
});

export const systemRoleSchema = z.enum([
  'public_visitor',
  'researcher',
  'academic_supervisor',
  'reviewer',
  'content_manager',
  'research_admin',
  'system_admin',
  'super_admin',
]);
