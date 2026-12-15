export type SystemRole =
  | 'public_visitor'
  | 'researcher'
  | 'academic_supervisor'
  | 'reviewer'
  | 'content_manager'
  | 'research_admin'
  | 'system_admin'
  | 'super_admin';

export type AccountStatus = 'active' | 'pending_verification' | 'suspended';

export interface RoleDefinition {
  slug: SystemRole;
  nameFa: string;
  description: string;
}

export interface UserRoleAssignment {
  id: string;
  roleSlug: SystemRole;
  scopeCenterId: string | null;
  assignedBy: string | null;
  createdAt: string;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  status: AccountStatus;
  emailVerified: boolean;
  mfaEnabled: boolean;
  roles: SystemRole[];
  roleAssignments: UserRoleAssignment[];
  permissions: EffectivePermissions;
  createdAt: string;
}

export interface EffectivePermissions {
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
  manageResearchCenters: boolean;
  manageResearchWorkflow: boolean;
  submitResearch: boolean;
  reviewSubmissions: boolean;
  superviseSubmissions: boolean;
  manageUsersAndRoles: boolean;
  viewAuditLogs: boolean;
}

export interface AuthResponse {
  token: string;
  expiresAt: string;
  user: AuthUser;
}

export interface BootstrapStatusResponse {
  requiresBootstrap: boolean;
  hasEnvPasscode: boolean;
}
