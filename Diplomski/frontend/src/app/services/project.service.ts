import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { 
  Project, 
  ProjectCreateRequest, 
  ProjectUpdateRequest, 
  ProjectListResponse, 
  ProjectResponse 
} from '../models/project.model';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class ProjectService {
  private apiUrl = `${environment.apiUrl}/api/projects`;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) { }

  // Note: Authentication is now handled via HTTP-only cookies
  // No need for manual header management

  // Get all projects
  getProjects(params?: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
    sortBy?: string;
    sortOrder?: string;
  }): Observable<ProjectListResponse> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, value.toString());
        }
      });
    }
    
    return this.http.get<ProjectListResponse>(
      `${this.apiUrl}?${queryParams.toString()}`,
      { }
    );
  }

  // Get single project
  getProject(id: string): Observable<ProjectResponse> {
    return this.http.get<ProjectResponse>(
      `${this.apiUrl}/${id}`,
      { }
    );
  }

  // Create new project
  createProject(projectData: ProjectCreateRequest): Observable<ProjectResponse> {
    return this.http.post<ProjectResponse>(
      this.apiUrl,
      projectData,
      { }
    );
  }

  // Update project
  updateProject(id: string, projectData: ProjectUpdateRequest): Observable<ProjectResponse> {
    return this.http.put<ProjectResponse>(
      `${this.apiUrl}/${id}`,
      projectData,
      { }
    );
  }

  // Delete project
  deleteProject(id: string): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(
      `${this.apiUrl}/${id}`,
      { }
    );
  }

  // Add member to project
  addMember(projectId: string, userId: string): Observable<{ success: boolean; message: string }> {
    return this.http.post<{ success: boolean; message: string }>(
      `${this.apiUrl}/${projectId}/members`,
      { user_id: userId },
      { }
    );
  }

  // Remove member from project
  removeMember(projectId: string, memberId: string): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(
      `${this.apiUrl}/${projectId}/members/${memberId}`,
      { }
    );
  }
}
