export interface InstitutionalIdentity {
  fullName: string;
  shortName: string;
  siteTitle: string;
  siteSubtitle: string;
  logoUrl: string;
  logoDarkUrl: string;
  faviconUrl: string;
  headerImageUrl: string;
  introduction: string;
  contactAddress: string;
  officialEmail: string;
  phoneNumber: string;
  socialLinks: {
    telegram?: string;
    linkedin?: string;
    twitter?: string;
    researchgate?: string;
    github?: string;
  };
  footerText: string;
  copyrightText: string;
}

export type PersonCategory =
  | 'directors'
  | 'faculty'
  | 'supervisors'
  | 'evaluators'
  | 'researchers'
  | 'core_members'
  | 'research_assistants';

export interface PersonProfile {
  id: string;
  userId?: string | null;
  fullName: string;
  avatarUrl: string;
  academicTitle: string;
  organizationalRole: string;
  specialty: string;
  researchInterests: string[];
  shortBio: string;
  cvSummary: string;
  email: string;
  showEmail: boolean;
  academicPageUrl?: string;
  researchCenterIds: string[];
  category: PersonCategory;
  isActive: boolean;
  displayOrder: number;
}

export interface ResearchCenter {
  id: string;
  title: string;
  code: string;
  description: string;
  imageUrl: string;
  leadId: string | null;
  membersCount: number;
  isActive: boolean;
}

export interface SiteSection {
  id: string;
  key: string;
  name: string;
  isEnabled: boolean;
  title: string;
  subtitle: string;
  description: string;
  imageUrl: string;
  displayOrder: number;
  itemCount: number;
  readMoreLink: string;
  textContent: string;
  targetAudience: 'all' | 'researchers' | 'students' | 'guests';
}

export interface HomepageConfig {
  headline: string;
  subheadline: string;
  backgroundImageUrl: string;
  ctaText: string;
  ctaLink: string;
  enableGlobalSearch: boolean;
  sectionOrder: string[];
  featuredResearchCenterIds: string[];
  featuredArticleIds: string[];
  featuredPeopleIds: string[];
  activeCallId: string;
}

export type MediaCategory =
  | 'profiles'
  | 'logos'
  | 'centers'
  | 'articles'
  | 'headers'
  | 'documents'
  | 'manuscripts';

export interface MediaAsset {
  id: string;
  storageKey: string;
  name: string;
  url: string;
  category: MediaCategory;
  displayName: string;
  fileSize: string;
  byteSize: number;
  mimeType: string;
  altText: string;
  uploadedAt: string;
  uploaderId: string | null;
  uploaderName?: string;
  isPrivate: boolean;
}

export interface MenuItem {
  id: string;
  title: string;
  path: string;
  isEnabled: boolean;
  displayOrder: number;
  parentId?: string | null;
  isExternal: boolean;
  targetGroup: 'public' | 'user_panel' | 'both';
}

export interface Announcement {
  id: string;
  type: 'announcement' | 'call';
  title: string;
  content: string;
  imageUrl?: string;
  attachmentMediaId?: string | null;
  attachmentUrl?: string;
  startDate: string;
  endDate: string;
  status: 'draft' | 'published' | 'scheduled' | 'archived';
  isActiveCall?: boolean;
}

export interface AppearanceSettings {
  primaryColor: string;
  secondaryColor: string;
  fontFamily: 'Vazirmatn' | 'Sahel' | 'Shabnam';
  visibleSections: Record<string, boolean>;
  seoTitle: string;
  seoDescription: string;
  ogImage: string;
}

export type CustomLabels = Record<string, string>;

export interface VersionSnapshot {
  id: string;
  versionNumber: number;
  timestamp: string;
  publishedAt?: string | null;
  authorId?: string | null;
  author: string;
  changesSummary: string;
  identity: InstitutionalIdentity;
  sections: SiteSection[];
  homepage: HomepageConfig;
  menus: MenuItem[];
  appearance: AppearanceSettings;
  status: 'draft' | 'published' | 'archived';
}

export interface AuditLogEntry {
  id: string;
  actorUserId: string | null;
  actorEmail: string;
  actorRoles: string[];
  action: string;
  resourceType: string;
  resourceId: string;
  oldValue?: string | null;
  newValue?: string | null;
  outcome: 'success' | 'denied' | 'error';
  ipAddress?: string | null;
  timestamp: string;
}

export interface PublicSitePayload {
  identity: InstitutionalIdentity;
  people: PersonProfile[];
  researchCenters: ResearchCenter[];
  sections: SiteSection[];
  homepage: HomepageConfig;
  menus: MenuItem[];
  announcements: Announcement[];
  appearance: AppearanceSettings;
  customLabels: CustomLabels;
  activePublishedVersion: number | null;
}
