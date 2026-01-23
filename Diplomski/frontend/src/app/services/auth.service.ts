import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { tap, map, catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { User, OrganizationMembership, UserSettings } from '../models/user.model';

// Re-export for backward compatibility  
export { User, OrganizationMembership, UserSettings };

export interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    user: User;
    token: string;
  };
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  first_name: string;
  last_name: string;
  username?: string;
  email: string;
  password: string;
  date_of_birth?: string;
  phone_number?: string;
  department?: string;
  position?: string;
  gender?: 'male' | 'female';
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = `${environment.apiUrl}/api/auth`;
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient) {
    // Check if user is already logged in (token stored in localStorage)
    this.checkAuthStatus();
  }

  private checkAuthStatus(): void {
    // Check localStorage for stored user data only
    // Token is now stored in HTTP-only cookie and sent automatically
    const storedUser = localStorage.getItem('currentUser');
    
    if (storedUser) {
      try {
        const user = JSON.parse(storedUser);
        this.currentUserSubject.next(user);
        // Token is automatically sent with requests via cookies
      } catch (error) {
        console.error('Error parsing stored user data:', error);
        this.clearStoredData();
      }
    }
  }

  login(credentials: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, credentials)
      .pipe(
        tap(response => {
          if (response.success) {
            // Store user data in localStorage
            localStorage.setItem('currentUser', JSON.stringify(response.data.user));
            this.currentUserSubject.next(response.data.user);
            
            // Store active organization ID in localStorage
            if (response.data.user.settings?.active_organization_id) {
              localStorage.setItem('activeOrganizationId', response.data.user.settings.active_organization_id);
            }
            
            // Token is automatically stored in HTTP-only cookie by server
          }
        })
      );
  }

  register(userData: RegisterRequest): Observable<{ success: boolean; message: string; data: { user: User } }> {
    return this.http.post<{ success: boolean; message: string; data: { user: User } }>(`${environment.apiUrl}/api/register`, userData)
      .pipe(
        tap(response => {
          if (response.success) {
            // Store user data in localStorage
            localStorage.setItem('currentUser', JSON.stringify(response.data.user));
            this.currentUserSubject.next(response.data.user);
          }
        })
      );
  }

  createOrganization(organizationData: any): Observable<{ success: boolean; message: string; data: { organization: any } }> {
    return this.http.post<{ success: boolean; message: string; data: { organization: any } }>(`${environment.apiUrl}/api/organizations/create`, organizationData, {
      withCredentials: true
    });
  }

  getApprovedOrganizations(): Observable<{ success: boolean; data: { organizations: any[] } }> {
    return this.http.get<{ success: boolean; data: { organizations: any[] } }>(`${this.apiUrl.replace('/auth', '/organizations')}/approved`, {
      withCredentials: true
    });
  }

  logout(): Observable<any> {
    return this.http.post(`${this.apiUrl}/logout`, {}, {
      withCredentials: true // Enable cookies for cross-origin requests
    })
      .pipe(
        tap(() => {
          // Clear user data from localStorage
          this.clearStoredData();
        })
      );
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  isAuthenticated(): boolean {
    return this.currentUserSubject.value !== null;
  }

  private clearStoredData(): void {
    // Clear all stored data
    this.currentUserSubject.next(null);
    localStorage.removeItem('currentUser');
  }

  // Method to get headers for API calls
  // Note: Token is now automatically sent via HTTP-only cookies
  getAuthHeaders(): { [key: string]: string } {
    // Return empty headers - authentication is handled via cookies
    return {};
  }


  // Get all users in organization
  getUsersInOrganization(params?: {
    page?: number;
    limit?: number;
    search?: string;
    role?: string;
    is_active?: boolean;
  }): Observable<{ success: boolean; data: { users: User[]; pagination: any } }> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, value.toString());
        }
      });
    }
    
    return this.http.get<{ success: boolean; data: { users: User[]; pagination: any } }>(
      `${this.apiUrl}/users/organization?${queryParams.toString()}`,
      { }
    );
  }

  // Get all users (admin only)
  getAllUsers(params?: {
    page?: number;
    limit?: number;
    search?: string;
    type?: string;
    is_active?: boolean;
  }): Observable<{ success: boolean; data: { users: User[]; pagination: any } }> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, value.toString());
        }
      });
    }
    
    return this.http.get<{ success: boolean; data: { users: User[]; pagination: any } }>(
      `${this.apiUrl}/users/all?${queryParams.toString()}`,
      { }
    );
  }

  // Update user profile
  updateProfile(updates: Partial<User>): Observable<{ success: boolean; data: { user: User } }> {
    return this.http.put<{ success: boolean; data: { user: User } }>(
      `${this.apiUrl}/profile`,
      updates,
      { }
    ).pipe(
      tap(response => {
        if (response.success) {
          this.currentUserSubject.next(response.data.user);
        }
      })
    );
  }

  // Upload user avatar
  uploadAvatar(file: File): Observable<{ success: boolean; data: { avatar_url: string } }> {
    const formData = new FormData();
    formData.append('avatar', file);
    
    return this.http.post<{ success: boolean; data: { avatar_url: string } }>(
      `${this.apiUrl}/upload-avatar`,
      formData,
      { }
    ).pipe(
      tap(response => {
        if (response.success) {
          // Update current user with new avatar URL
          const currentUser = this.currentUserSubject.value;
          if (currentUser) {
            currentUser.avatar_url = response.data.avatar_url;
            this.currentUserSubject.next(currentUser);
          }
        }
      })
    );
  }

  // Ban user
  banUser(userId: string): Observable<{ success: boolean; message: string }> {
    return this.http.put<{ success: boolean; message: string }>(
      `${this.apiUrl}/user/${userId}/ban`,
      {},
      { }
    );
  }

  // Unban user
  unbanUser(userId: string): Observable<{ success: boolean; message: string }> {
    return this.http.put<{ success: boolean; message: string }>(
      `${this.apiUrl}/user/${userId}/unban`,
      {},
      { }
    );
  }

  // Get invitations by email (for unregistered users)
  getInvitationsByEmail(email: string): Observable<{ success: boolean; data: { invitations: any[] } }> {
    return this.http.get<{ success: boolean; data: { invitations: any[] } }>(
      `${this.apiUrl.replace('/auth', '/invitations')}/email/${email}`,
      { }
    );
  }

  // Accept invitation
  acceptInvitation(invitationId: string, userId: string): Observable<{ success: boolean; message: string }> {
    return this.http.post<{ success: boolean; message: string }>(
      `${this.apiUrl.replace('/auth', '/invitations')}/${invitationId}/accept`,
      { user_id: userId },
      { }
    );
  }

  // Decline invitation
  declineInvitation(invitationId: string): Observable<{ success: boolean; message: string }> {
    return this.http.post<{ success: boolean; message: string }>(
      `${this.apiUrl.replace('/auth', '/invitations')}/${invitationId}/decline`,
      {},
      { }
    );
  }

  // Admin methods
  getAllOrganizationsAdmin(params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
  }): Observable<{ success: boolean; data: { organizations: any[]; pagination: any } }> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, value.toString());
        }
      });
    }
    
    return this.http.get<{ success: boolean; data: { organizations: any[]; pagination: any } }>(
      `${this.apiUrl.replace('/auth', '/organizations')}/admin/all?${queryParams.toString()}`,
      { }
    );
  }

  getPendingOrganizations(params?: {
    page?: number;
    limit?: number;
  }): Observable<{ success: boolean; data: { organizations: any[]; pagination: any } }> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, value.toString());
        }
      });
    }
    
    return this.http.get<{ success: boolean; data: { organizations: any[]; pagination: any } }>(
      `${this.apiUrl.replace('/auth', '/organizations')}/admin/pending?${queryParams.toString()}`,
      { }
    );
  }

  approveOrganization(organizationId: string): Observable<{ success: boolean; message: string }> {
    const url = `${this.apiUrl.replace('/auth', '/organizations')}/${organizationId}/approve`;
    console.log('Approving organization:', organizationId, 'URL:', url);
    return this.http.put<{ success: boolean; message: string }>(
      url,
      {},
      { }
    );
  }

  rejectOrganization(organizationId: string): Observable<{ success: boolean; message: string }> {
    const url = `${this.apiUrl.replace('/auth', '/organizations')}/${organizationId}/reject`;
    console.log('Rejecting organization:', organizationId, 'URL:', url);
    return this.http.put<{ success: boolean; message: string }>(
      url,
      {},
      { }
    );
  }

  // Profile management methods
  changePassword(passwordData: { currentPassword: string; newPassword: string }): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/change-password`, passwordData, { });
  }

  deleteProfile(): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/profile`, { });
  }

  getUserOrganizations(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl.replace('/auth', '/organizations')}/my-organizations`, { });
  }

  getOrganizationById(organizationId: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl.replace('/auth', '/organizations')}/${organizationId}`, { });
  }

  leaveOrganization(organizationId: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl.replace('/auth', '/organizations')}/${organizationId}/leave`, {}, { });
  }

  // Refresh user data to get updated organizations
  refreshUserData(): Observable<User> {
    // Get current user profile from API to get updated organizations
    return this.http.get<{ success: boolean; data: { user: User } }>(`${this.apiUrl}/profile`, {
      withCredentials: true
    }).pipe(
      tap(response => {
        if (response.success) {
          // Update the stored user data
          localStorage.setItem('currentUser', JSON.stringify(response.data.user));
          this.currentUserSubject.next(response.data.user);
          
          // Update active organization ID in localStorage
          if (response.data.user.settings?.active_organization_id) {
            localStorage.setItem('activeOrganizationId', response.data.user.settings.active_organization_id);
          }
          
          console.log('User data refreshed successfully');
        }
      }),
      map(response => response.data.user),
      catchError(error => {
        console.error('Error refreshing user data:', error);
        // Fallback to page reload if API call fails
        window.location.reload();
        throw error;
      })
    );
  }

  // Block organization (set approved to false)
  blockOrganization(orgId: string): Observable<{ success: boolean; message: string }> {
    return this.http.put<{ success: boolean; message: string }>(
      `${environment.apiUrl}/api/organizations/${orgId}/block`,
      {},
      { }
    );
  }

  // Delete organization with cascade deletion
  deleteOrganization(orgId: string): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(
      `${environment.apiUrl}/api/organizations/${orgId}`,
      { }
    );
  }

  // System health and statistics
  getApiHealth(): Observable<{ success: boolean; data: any }> {
    return this.http.get<{ success: boolean; data: any }>(
      `${environment.apiUrl}/api/system/health/api`,
      { }
    );
  }

  getDatabaseHealth(): Observable<{ success: boolean; data: any }> {
    return this.http.get<{ success: boolean; data: any }>(
      `${environment.apiUrl}/api/system/health/database`,
      { }
    );
  }

  getSystemStats(): Observable<{ success: boolean; data: any }> {
    return this.http.get<{ success: boolean; data: any }>(
      `${environment.apiUrl}/api/system/stats`,
      { }
    );
  }

  // Canvas methods
  saveCanvas(canvasData: {
    name: string;
    blocks: any[];
    connections: any[];
    canvasOffset: { x: number; y: number };
    scale: number;
  }): Observable<{ success: boolean; message: string; data: { canvas: any } }> {
    return this.http.post<{ success: boolean; message: string; data: { canvas: any } }>(
      `${environment.apiUrl}/api/users/canvases`,
      canvasData,
      { }
    );
  }

  getCanvases(): Observable<{ success: boolean; data: { canvases: any[] } }> {
    return this.http.get<{ success: boolean; data: { canvases: any[] } }>(
      `${environment.apiUrl}/api/users/canvases`,
      { }
    );
  }

  getCanvas(canvasId: string): Observable<{ success: boolean; data: { canvas: any } }> {
    return this.http.get<{ success: boolean; data: { canvas: any } }>(
      `${environment.apiUrl}/api/users/canvases/${canvasId}`,
      { }
    );
  }

  updateCanvas(canvasId: string, canvasData: {
    name: string;
    blocks: any[];
    connections: any[];
    canvasOffset: { x: number; y: number };
    scale: number;
  }): Observable<{ success: boolean; message: string; data: { canvas: any } }> {
    return this.http.put<{ success: boolean; message: string; data: { canvas: any } }>(
      `${environment.apiUrl}/api/users/canvases/${canvasId}`,
      canvasData,
      { }
    );
  }

  deleteCanvas(canvasId: string): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(
      `${environment.apiUrl}/api/users/canvases/${canvasId}`,
      { }
    );
  }
}
