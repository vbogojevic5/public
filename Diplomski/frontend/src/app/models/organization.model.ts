export interface Organization {
  _id: string;
  name: string;
  description?: string;
  industry?: string;
  size?: string;
  member_count?: number;
  task_types?: string[];
  approved: boolean;
  created_by: string;
  avatar_url?: string;
  owner?: {
    user_id: string;
    username: string;
    email: string;
    first_name: string;
    last_name: string;
  };
  website?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    country?: string;
    zip_code?: string;
  };
  integrations?: {
    slack?: {
      team_id?: string;
      team_name?: string;
      channels?: Array<{
        channel_id: string;
        channel_name: string;
        is_default: boolean;
      }>;
      is_active?: boolean;
    };
  };
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationMembership {
  organization_id: {
    _id: string;
    name: string;
    description?: string;
    industry?: string;
    size?: string;
    member_count?: number;
    task_types?: string[];
    avatar_url?: string;
    website?: string;
    address?: {
      street?: string;
      city?: string;
      state?: string;
      country?: string;
      zip_code?: string;
    };
    integrations?: {
      slack?: {
        team_id?: string;
        team_name?: string;
        channels?: Array<{
          channel_id: string;
          channel_name: string;
          is_default: boolean;
        }>;
        is_active?: boolean;
      };
    };
  };
  role: 'owner' | 'manager' | 'employee';
  is_team_manager: boolean;
  joined_at: string;
}

export interface UpdateOrganizationRequest {
  name?: string;
  description?: string;
  industry?: string;
  size?: string;
  task_types?: string[];
}

export interface OrganizationResponse {
  success: boolean;
  data: {
    organization: Organization;
  };
  message?: string;
}
