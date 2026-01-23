import { OrganizationMembership } from './organization.model';

export interface User {
  _id: string;
  first_name: string;
  last_name: string;
  username: string;
  email: string;
  type: 'system_admin' | 'user';
  organizations: OrganizationMembership[];
  settings: UserSettings;
  date_of_birth: string;
  start_date: string;
  phone_number?: string;
  department?: string;
  position?: string;
  gender?: 'male' | 'female';
  avatar_url?: string;
  is_active: boolean;
  last_login?: string;
  created_at: string;
  updated_at: string;
}

// Re-export for backward compatibility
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
    organization_id?: string;
    org_id?: string;
    last_accessed_at: string;
  }>;
}

