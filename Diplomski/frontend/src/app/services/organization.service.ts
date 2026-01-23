import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import { UpdateOrganizationRequest, OrganizationResponse } from '../models/organization.model';
import { OrganizationInvitation, OrganizationInvitationCreateRequest } from '../models/organization-invitation.model';

// Re-export for backward compatibility
export { OrganizationInvitation };

// Local CreateInvitationRequest interface for organization service (different from model)
export interface CreateInvitationRequest {
  email: string;
  role?: 'owner' | 'manager' | 'employee';
  is_team_manager?: boolean;
  message?: string;
}

export interface CreateOrganizationRequest {
  name: string;
  description?: string;
  industry?: string;
  size?: string;
}

export interface InvitationResponse {
  success: boolean;
  data: {
    invitation: OrganizationInvitation;
  };
  message?: string;
}

@Injectable({
  providedIn: 'root'
})
export class OrganizationService {
  private organizationsApiUrl = `${environment.apiUrl}/api/organizations`;
  private invitationsApiUrl = `${environment.apiUrl}/api/invitations`;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) { }

  // Note: Authentication is now handled via HTTP-only cookies
  // No need for manual header management

  // Create organization
  createOrganization(organizationData: CreateOrganizationRequest): Observable<{ success: boolean; message: string; data: { organization: any } }> {
    return this.http.post<{ success: boolean; message: string; data: { organization: any } }>(`${this.organizationsApiUrl}/create`, organizationData, {
      withCredentials: true
    });
  }

  // Create organization invitation
  createInvitation(invitationData: CreateInvitationRequest): Observable<InvitationResponse> {
    return this.http.post<InvitationResponse>(this.invitationsApiUrl, invitationData, {
      withCredentials: true
    });
  }

  // Get invitations by email (for unregistered users)
  getInvitationsByEmail(email: string): Observable<{ success: boolean; data: { invitations: OrganizationInvitation[] } }> {
    return this.http.get<{ success: boolean; data: { invitations: OrganizationInvitation[] } }>(`${this.invitationsApiUrl}/email/${email}`);
  }

  // Accept invitation
  acceptInvitation(invitationId: string): Observable<{ success: boolean; message: string }> {
    const currentUser = this.authService.getCurrentUser();
    if (!currentUser) {
      throw new Error('User not authenticated');
    }
    
    return this.http.post<{ success: boolean; message: string }>(`${this.invitationsApiUrl}/${invitationId}/accept`, {
      user_id: currentUser._id
    }, {
      withCredentials: true
    });
  }

  // Decline invitation
  declineInvitation(invitationId: string): Observable<{ success: boolean; message: string }> {
    const currentUser = this.authService.getCurrentUser();
    return this.http.post<{ success: boolean; message: string }>(`${this.invitationsApiUrl}/${invitationId}/decline`, {
      user_id: currentUser?._id
    }, {
      withCredentials: true
    });
  }

  // Get user's role in active organization
  getUserRoleInActiveOrganization(): 'owner' | 'manager' | 'employee' | null {
    const user = this.authService.getCurrentUser();
    if (!user || !user.settings.active_organization_id) {
      return null;
    }

    const activeOrg = user.organizations.find(org => 
      (typeof org.organization_id === 'string' ? org.organization_id : org.organization_id._id) === user.settings.active_organization_id
    );

    return activeOrg ? activeOrg.role : null;
  }

  // Check if user can invite people to organization
  canInviteToOrganization(): boolean {
    const role = this.getUserRoleInActiveOrganization();
    return role === 'owner' || role === 'manager';
  }

  // Check if user can create projects
  canCreateProject(): boolean {
    const role = this.getUserRoleInActiveOrganization();
    return role === 'owner' || role === 'manager';
  }

  // Check if user can create tasks
  canCreateTask(): boolean {
    const role = this.getUserRoleInActiveOrganization();
    return role === 'owner' || role === 'manager' || role === 'employee';
  }

  // Check if user can manage organization settings
  canManageOrganization(): boolean {
    const role = this.getUserRoleInActiveOrganization();
    return role === 'owner';
  }

  // Kick user from organization
  kickUser(userId: string): Observable<any> {
    return this.http.post(`${this.organizationsApiUrl}/kick-user`, { userId }, {
      withCredentials: true
    });
  }

  // Change member role (owners only)
  changeMemberRole(userId: string, role: 'manager' | 'employee'): Observable<any> {
    return this.http.post(`${this.organizationsApiUrl}/change-member-role`, { userId, role }, {
      withCredentials: true
    });
  }

  // Update organization settings
  updateOrganization(updateData: UpdateOrganizationRequest): Observable<OrganizationResponse> {
    return this.http.put<OrganizationResponse>(`${this.organizationsApiUrl}/update`, updateData, {
      withCredentials: true
    });
  }

  // Upload organization avatar
  uploadOrganizationAvatar(file: File): Observable<{ success: boolean; data: { avatar_url: string } }> {
    const formData = new FormData();
    formData.append('avatar', file);
    
    return this.http.post<{ success: boolean; data: { avatar_url: string } }>(
      `${this.organizationsApiUrl}/upload-avatar`,
      formData,
      { withCredentials: true }
    );
  }

  // Get organization by ID
  getOrganizationById(organizationId: string): Observable<OrganizationResponse> {
    return this.http.get<OrganizationResponse>(`${this.organizationsApiUrl}/${organizationId}`, {
      withCredentials: true
    });
  }

  // Get current organization (for the logged-in user)
  getCurrentOrganization(): Observable<OrganizationResponse> {
    return this.http.get<OrganizationResponse>(`${this.organizationsApiUrl}/current`, {
      withCredentials: true
    });
  }

  // Force refresh current organization data
  refreshCurrentOrganization(): Observable<OrganizationResponse> {
    // Add timestamp to prevent caching
    const timestamp = new Date().getTime();
    return this.http.get<OrganizationResponse>(`${this.organizationsApiUrl}/current?t=${timestamp}`, {
      withCredentials: true
    });
  }

  // Get organization members
  getOrganizationMembers(organizationId: string): Observable<any> {
    return this.http.get(`${this.organizationsApiUrl}/${organizationId}/members`, {
      withCredentials: true
    });
  }

  // Slack Integration Methods
  getSlackStatus(organizationId: string): Observable<any> {
    return this.http.get(`${environment.apiUrl}/api/slack/status/${organizationId}`, {
      withCredentials: true
    });
  }

  initiateSlackIntegration(organizationId: string): Observable<any> {
    return this.http.get(`${environment.apiUrl}/api/slack/integrate/${organizationId}`, {
      withCredentials: true
    });
  }

  getSlackChannels(organizationId: string): Observable<any> {
    return this.http.get(`${environment.apiUrl}/api/slack/channels/${organizationId}`, {
      withCredentials: true
    });
  }

  updateSlackChannels(organizationId: string, channels: any[]): Observable<any> {
    return this.http.put(`${environment.apiUrl}/api/slack/channels/${organizationId}`, {
      channels: channels
    }, {
      withCredentials: true
    });
  }

  testSlackIntegration(organizationId: string): Observable<any> {
    return this.http.get(`${environment.apiUrl}/api/slack/test/${organizationId}`, {
      withCredentials: true
    });
  }

  disconnectSlack(organizationId: string): Observable<any> {
    return this.http.delete(`${environment.apiUrl}/api/slack/disconnect/${organizationId}`, {
      withCredentials: true
    });
  }

  sendCustomSlackMessage(organizationId: string, messageData: { channel_id: string; message: string }): Observable<any> {
    return this.http.post(`${environment.apiUrl}/api/slack/send-message/${organizationId}`, messageData, {
      withCredentials: true
    });
  }

  createSlackPoll(organizationId: string, pollData: { question: string; options: string[]; channel_id: string }): Observable<any> {
    return this.http.post(`${environment.apiUrl}/api/slack/create-poll/${organizationId}`, pollData, {
      withCredentials: true
    });
  }
}
