import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import { OrganizationMembership } from '../models/organization.model';

export interface UserProfile {
  _id: string;
  first_name: string;
  last_name: string;
  username: string;
  email: string;
  type: string;
  organizations: OrganizationMembership[];
  settings: UserSettings;
  created_at: string;
  updated_at: string;
}

// Re-export for backward compatibility
export { OrganizationMembership };

export interface UserSettings {
  active_organization_id?: {
    _id: string;
    name: string;
    description: string;
  };
  theme: 'light' | 'dark';
  notifications: {
    email_notifications: boolean;
    task_assigned: boolean;
    task_completed: boolean;
    task_overdue: boolean;
    task_due_soon: boolean;
    status_change: boolean;
    priority_change: boolean;
    due_date_change: boolean;
    project_invite: boolean;
    project_created: boolean;
    project_completed: boolean;
    member_added: boolean;
    member_removed: boolean;
    organization_invitation: boolean;
    comment_mention: boolean;
    comment_added: boolean;
    system_announcement: boolean;
    maintenance_notice: boolean;
  };
  last_accessed_organizations: Array<{
    organization_id: string;
    last_accessed_at: string;
  }>;
}

export interface SetActiveOrganizationRequest {
  organization_id: string;
}

export interface SetActiveOrganizationResponse {
  success: boolean;
  message: string;
  data: {
    token: string;
    active_organization_id: string;
  };
}

export interface UpdateSettingsRequest {
  theme?: 'light' | 'dark';
  notifications?: Partial<UserSettings['notifications']>;
}

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private apiUrl = `${environment.apiUrl}/api/users`;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) { }

  // Note: Authentication is now handled via HTTP-only cookies
  // No need for manual header management

  getUserProfile(): Observable<{ success: boolean; data: { user: UserProfile } }> {
    // Check if user is authenticated before making API calls
    if (!this.authService.isAuthenticated()) {
      return new Observable(observer => {
        observer.error('User not authenticated');
        observer.complete();
      });
    }

    return this.http.get<{ success: boolean; data: { user: UserProfile } }>(`${this.apiUrl}/profile`, { });
  }

  setActiveOrganization(organizationId: string): Observable<SetActiveOrganizationResponse> {
    return this.http.put<SetActiveOrganizationResponse>(`${this.apiUrl}/active-organization`, {
      organization_id: organizationId
    }, { });
  }

  updateSettings(settings: UpdateSettingsRequest): Observable<{ success: boolean; message: string; data: { settings: UserSettings } }> {
    return this.http.put<{ success: boolean; message: string; data: { settings: UserSettings } }>(`${this.apiUrl}/settings`, settings, {
      withCredentials: true
    });
  }
}
