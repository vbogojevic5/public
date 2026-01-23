export interface Team {
  _id: string;
  name: string;
  description?: string;
  organization_id: string;
  manager_id: string;
  team_lead_id?: string;
  members: TeamMember[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

import { User } from './user.model';

export interface TeamMember {
  user_id: string | User;
  role: 'member' | 'lead';
  joined_at: string;
}

export interface TeamCreateRequest {
  name: string;
  description?: string;
  manager_id: string;
  team_lead_id?: string;
  members?: string[];
}

export interface TeamUpdateRequest {
  name?: string;
  description?: string;
  manager_id?: string;
  team_lead_id?: string;
  members?: string[];
  is_active?: boolean;
}

export interface TeamListResponse {
  success: boolean;
  data: {
    teams: Team[];
    pagination: {
      current: number;
      pages: number;
      total: number;
    };
  };
}

export interface TeamResponse {
  success: boolean;
  data: {
    team: Team;
  };
}
