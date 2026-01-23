export interface OrganizationInvitation {
  _id: string;
  organization_id: string;
  invited_by: string;
  invited_user_email: string;
  invited_user_id?: string;
  role: 'owner' | 'manager' | 'employee';
  is_team_manager: boolean;
  status: 'pending' | 'accepted' | 'declined' | 'expired';
  expires_at: string;
  message?: string;
  accepted_at?: string;
  declined_at?: string;
  created_at: string;
  updated_at: string;
}

export interface OrganizationInvitationCreateRequest {
  organization_id: string;
  invited_user_email: string;
  role?: 'owner' | 'manager' | 'employee';
  is_team_manager?: boolean;
  message?: string;
  expires_in_days?: number;
}

export interface OrganizationInvitationResponse {
  success: boolean;
  data: {
    invitation: OrganizationInvitation;
  };
  message?: string;
}

export interface OrganizationInvitationListResponse {
  success: boolean;
  data: {
    invitations: OrganizationInvitation[];
    pagination: {
      current: number;
      pages: number;
      total: number;
    };
  };
}
