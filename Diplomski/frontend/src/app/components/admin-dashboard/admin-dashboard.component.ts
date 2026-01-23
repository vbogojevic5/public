import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService, User } from '../../services/auth.service';

interface Organization {
  _id: string;
  name: string;
  industry?: string;
  size: string;
  status: 'pending' | 'approved' | 'rejected';
  owner?: {
    user_id: string;
    username: string;
    email: string;
    first_name: string;
    last_name: string;
  };
  created_at: string;
}

interface PendingRequest {
  _id: string;
  type: 'user' | 'organization';
  name: string;
  email: string;
  organization?: string;
  role: string;
  created_at: string;
}

@Component({
  selector: 'app-admin-dashboard',
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.css']
})
export class AdminDashboardComponent implements OnInit {
  currentUser: User | null = null;
  
  // Statistics
  totalOrganizations = 0;
  totalUsers = 0;
  pendingApprovals = 0;
  activeProjects = 0;
  
  // Data arrays for overview
  organizations: Organization[] = [];
  users: User[] = [];
  pendingRequests: PendingRequest[] = [];
  
  // System status
  apiHealth = { status: 'checking', uptime: 0 };
  databaseHealth = { status: 'checking', collections: {} };
  systemStats = {
    overview: { totalUsers: 0, totalOrganizations: 0, totalTasks: 0, totalProjects: 0 },
    metrics: { taskCompletionRate: 0, activeUserRate: 0 },
    recentActivity: { newUsersToday: 0, newTasksToday: 0 }
  };

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    
    // Check if user is admin
    if (!this.currentUser || this.currentUser.type !== 'system_admin') {
      this.router.navigate(['/login']);
      return;
    }
    
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    this.loadOrganizations();
    this.loadUsers();
    this.loadPendingRequests();
    this.loadStatistics();
    this.loadSystemStatus();
  }

  loadOrganizations(): void {
    this.authService.getAllOrganizationsAdmin({ 
      status: 'approved',
      page: 1,
      limit: 5,
      search: ''
    }).subscribe({
      next: (response) => {
        if (response.success) {
          this.organizations = response.data.organizations;
        }
      },
      error: (error) => {
        console.error('Error loading organizations:', error);
      }
    });
  }

  loadUsers(): void {
    this.authService.getAllUsers({
      page: 1,
      limit: 5,
      search: ''
    }).subscribe({
      next: (response) => {
        if (response.success) {
          this.users = response.data.users;
        }
      },
      error: (error) => {
        console.error('Error loading users:', error);
      }
    });
  }

  loadPendingRequests(): void {
    this.authService.getPendingOrganizations().subscribe({
      next: (response) => {
        if (response.success) {
          // Transform organizations to pending requests format - limit to 3 for overview
          this.pendingRequests = response.data.organizations.slice(0, 3).map(org => ({
            _id: org._id,
            type: 'organization',
            name: org.name,
            email: org.created_by?.email || '',
            organization: org.name,
            role: 'Owner',
            created_at: org.created_at
          }));
        }
      },
      error: (error) => {
        console.error('Error loading pending requests:', error);
      }
    });
  }

  loadStatistics(): void {
    // TODO: Implement API calls to get statistics
    this.totalOrganizations = this.organizations.length;
    this.totalUsers = this.users.length;
    this.pendingApprovals = this.pendingRequests.length;
    this.activeProjects = 0; // TODO: Get from API
  }

  loadSystemStatus(): void {
    // Load API health
    this.authService.getApiHealth().subscribe({
      next: (response) => {
        if (response.success) {
          this.apiHealth = response.data;
        }
      },
      error: (error) => {
        console.error('Error loading API health:', error);
        this.apiHealth = { status: 'error', uptime: 0 };
      }
    });

    // Load database health
    this.authService.getDatabaseHealth().subscribe({
      next: (response) => {
        if (response.success) {
          this.databaseHealth = response.data;
        }
      },
      error: (error) => {
        console.error('Error loading database health:', error);
        this.databaseHealth = { status: 'error', collections: {} };
      }
    });

    // Load system statistics
    this.authService.getSystemStats().subscribe({
      next: (response) => {
        if (response.success) {
          this.systemStats = response.data;
        }
      },
      error: (error) => {
        console.error('Error loading system stats:', error);
      }
    });
  }

  viewAllOrganizations(): void {
    this.router.navigate(['/admin/organizations']);
  }

  viewAllPendingRequests(): void {
    this.router.navigate(['/admin/pending-requests']);
  }

  viewAllUsers(): void {
    this.router.navigate(['/admin/users']);
  }
}