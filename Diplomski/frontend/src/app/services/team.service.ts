import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from './auth.service';
import { Team, TeamMember, TeamListResponse, TeamResponse } from '../models/team.model';

// Re-export for backward compatibility
export { Team, TeamMember, TeamListResponse, TeamResponse };

export interface OrganizationMember {
  _id: string;
  first_name: string;
  last_name: string;
  username: string;
  email: string;
  position?: string;
  department?: string;
  avatar_url?: string;
  is_team_member: boolean;
}

export interface OrganizationMembersResponse {
  success: boolean;
  data: {
    members: OrganizationMember[];
  };
}

@Injectable({
  providedIn: 'root'
})
export class TeamService {
  private apiUrl = `${environment.apiUrl}/api/teams`;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) { }

  // Note: Authentication is now handled via HTTP-only cookies
  // No need for manual header management

  // Get all teams for organization
  getTeams(includeInactive = false): Observable<TeamListResponse> {
    // Check if user is authenticated before making API calls
    if (!this.authService.isAuthenticated()) {
      return new Observable(observer => {
        observer.next({
          success: true,
          data: {
            teams: [],
            pagination: {
              current: 1,
              pages: 1,
              total: 0
            }
          }
        });
        observer.complete();
      });
    }

    const params = includeInactive ? { include_inactive: 'true' } : {};
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      queryParams.append(key, value.toString());
    });
    
    return this.http.get<TeamListResponse>(
      `${this.apiUrl}?${queryParams.toString()}`,
      { }
    );
  }

  // Get single team
  getTeam(id: string): Observable<TeamResponse> {
    return this.http.get<TeamResponse>(
      `${this.apiUrl}/${id}`,
      { }
    );
  }

  // Create new team
  createTeam(teamData: {
    name: string;
    description?: string;
    team_lead_id?: string;
  }): Observable<TeamResponse> {
    return this.http.post<TeamResponse>(
      this.apiUrl,
      teamData,
      { }
    );
  }

  // Update team
  updateTeam(id: string, teamData: {
    name?: string;
    description?: string;
  }): Observable<TeamResponse> {
    return this.http.put<TeamResponse>(
      `${this.apiUrl}/${id}`,
      teamData,
      { }
    );
  }

  // Delete team
  deleteTeam(id: string): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(
      `${this.apiUrl}/${id}`,
      { }
    );
  }

  // Add member to team
  addMember(teamId: string, userId: string, role: 'member' | 'lead' = 'member'): Observable<{ success: boolean; message: string }> {
    return this.http.post<{ success: boolean; message: string }>(
      `${this.apiUrl}/${teamId}/members`,
      { user_id: userId, role },
      { }
    );
  }

  // Remove member from team
  removeMember(teamId: string, memberId: string): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(
      `${this.apiUrl}/${teamId}/members/${memberId}`,
      { }
    );
  }

  // Set team lead
  setTeamLead(teamId: string, userId: string): Observable<{ success: boolean; message: string }> {
    return this.http.post<{ success: boolean; message: string }>(
      `${this.apiUrl}/${teamId}/team-lead`,
      { user_id: userId },
      { }
    );
  }

  // Get organization members
  getOrganizationMembers(teamId?: string): Observable<OrganizationMembersResponse> {
    // Check if user is authenticated before making API calls
    if (!this.authService.isAuthenticated()) {
      return new Observable(observer => {
        observer.next({
          success: true,
          data: {
            members: []
          }
        });
        observer.complete();
      });
    }

    const params = teamId ? { team_id: teamId } : {};
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      queryParams.append(key, value.toString());
    });
    
    return this.http.get<OrganizationMembersResponse>(
      `${this.apiUrl}/members?${queryParams.toString()}`,
      { }
    );
  }
}
