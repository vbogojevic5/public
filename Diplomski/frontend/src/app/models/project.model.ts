import { User } from './user.model';

// Re-export User for components that import from project.model
export { User } from './user.model';

export interface Project {
  _id: string;
  name: string;
  project_number?: number;
  description?: string;
  client?: string;
  organization_id: string;
  created_by: User;
  status: 'planning' | 'active' | 'on-hold' | 'completed' | 'archived';
  start_date?: string;
  end_date?: string;
  actual_start_date?: string;
  actual_end_date?: string;
  assignees?: User[];
  budget?: number;
  archived: boolean;
  archived_at?: string;
  archived_by?: User;
  created_at: string;
  updated_at: string;
}

// Re-export OrganizationMembership from organization.model
import { OrganizationMembership } from './organization.model';
export { OrganizationMembership };

export interface UserSettings {
  active_organization_id?: string;
  theme: 'light' | 'dark';
  notifications: {
    email: boolean;
    push: boolean;
    task_assignments: boolean;
    project_updates: boolean;
    mentions: boolean;
  };
  last_accessed_organizations: Array<{
    org_id: string;
    last_accessed_at: string;
  }>;
}

export interface ProjectCreateRequest {
  name: string;
  description?: string;
  client?: string;
  start_date?: string;
  end_date?: string;
  assignees?: string[]; // Deprecated - ignored by backend, kept for backward compatibility
}

export interface ProjectUpdateRequest {
  name?: string;
  description?: string;
  client?: string;
  status?: 'planning' | 'active' | 'on-hold' | 'completed' | 'archived';
  start_date?: string;
  end_date?: string;
}

export interface ProjectListResponse {
  success: boolean;
  data: {
    projects: Project[];
    pagination: {
      current: number;
      pages: number;
      total: number;
    };
  };
}

export interface ProjectResponse {
  success: boolean;
  data: {
    project: Project;
  };
}
