export type UserRole = 
  | 'super_admin' 
  | 'identity_manager' 
  | 'people_manager' 
  | 'sections_manager' 
  | 'homepage_manager' 
  | 'media_manager' 
  | 'menu_manager' 
  | 'announcement_manager' 
  | 'appearance_manager' 
  | 'seo_manager' 
  | 'content_editor';

export interface CMSPermissions {
  manageIdentity: boolean;
  managePeople: boolean;
  manageSections: boolean;
  manageHomepage: boolean;
  manageMedia: boolean;
  manageMenus: boolean;
  manageAnnouncements: boolean;
  manageAppearance: boolean;
  manageSeo: boolean;
  publishContent: boolean;
  rollbackContent: boolean;
}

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
  fullName: string;
  avatarUrl: string;
  academicTitle: string; // e.g. استاد تمام، دکتری تخصصی
  organizationalRole: string; // e.g. رئیس پژوهشکده هوش مصنوعی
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
  leadId: string;
  membersCount: number;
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
  sectionOrder: string[]; // array of section IDs in order
  featuredResearchCenterIds: string[];
  featuredArticleIds: string[];
  featuredPeopleIds: string[];
  activeCallId: string;
}

export interface MediaAsset {
  id: string;
  name: string;
  url: string;
  category: 'profiles' | 'logos' | 'centers' | 'articles' | 'headers' | 'documents';
  displayName: string;
  fileSize: string;
  mimeType: string;
  altText: string;
  uploadedAt: string;
  uploaderName?: string;
  isPrivate: boolean;
}

export interface MenuItem {
  id: string;
  title: string;
  path: string;
  isEnabled: boolean;
  displayOrder: number;
  parentId?: string;
  isExternal: boolean;
  targetGroup: 'public' | 'user_panel' | 'both';
}

export interface Announcement {
  id: string;
  type: 'announcement' | 'call';
  title: string;
  content: string;
  imageUrl?: string;
  attachmentUrl?: string;
  startDate: string;
  endDate: string;
  status: 'draft' | 'published' | 'scheduled' | 'archived';
  isActiveCall?: boolean;
}

export interface AppearanceSettings {
  primaryColor: string; // hex or tailwind class
  secondaryColor: string;
  fontFamily: 'Vazirmatn' | 'Sahel' | 'Shabnam';
  visibleSections: Record<string, boolean>;
  seoTitle: string;
  seoDescription: string;
  ogImage: string;
}

export interface CustomLabels {
  [key: string]: string;
}

export interface VersionSnapshot {
  id: string;
  timestamp: string;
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
  actorName: string;
  actorRole: string;
  action: 'create' | 'update' | 'delete' | 'publish' | 'rollback';
  resourceType: string;
  resourceId: string;
  oldValue?: string;
  newValue?: string;
  timestamp: string;
  isPublished: boolean;
}
