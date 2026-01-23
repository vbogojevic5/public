import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService, User } from '../../services/auth.service';

@Component({
  selector: 'app-admin-users',
  templateUrl: './admin-users.component.html',
  styleUrls: ['./admin-users.component.css']
})
export class AdminUsersComponent implements OnInit {
  currentUser: User | null = null;
  users: User[] = [];
  
  // Search and pagination
  searchTerm = '';
  currentPage = 1;
  pageSize = 10;
  totalUsers = 0;
  
  // Make Math available in template
  Math = Math;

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
    
    this.loadUsers();
  }

  loadUsers(): void {
    this.authService.getAllUsers({
      page: this.currentPage,
      limit: this.pageSize,
      search: this.searchTerm
    }).subscribe({
      next: (response) => {
        if (response.success) {
          this.users = response.data.users;
          this.totalUsers = response.data.pagination.total;
        }
      },
      error: (error) => {
        console.error('Error loading users:', error);
      }
    });
  }

  onSearch(): void {
    this.currentPage = 1;
    this.loadUsers();
  }

  refreshUsers(): void {
    this.loadUsers();
  }

  previousPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.loadUsers();
    }
  }

  nextPage(): void {
    if (this.currentPage * this.pageSize < this.totalUsers) {
      this.currentPage++;
      this.loadUsers();
    }
  }

  toggleUserStatus(userId: string, isActive: boolean): void {
    if (isActive) {
      this.unbanUser(userId);
    } else {
      this.banUser(userId);
    }
  }

  banUser(userId: string): void {
    this.authService.banUser(userId).subscribe({
      next: (response) => {
        if (response.success) {
          // Update user status in local array
          const user = this.users.find(u => u._id === userId);
          if (user) {
            user.is_active = false;
          }
        }
      },
      error: (error) => {
        console.error('Error banning user:', error);
      }
    });
  }

  unbanUser(userId: string): void {
    this.authService.unbanUser(userId).subscribe({
      next: (response) => {
        if (response.success) {
          // Update user status in local array
          const user = this.users.find(u => u._id === userId);
          if (user) {
            user.is_active = true;
          }
        }
      },
      error: (error) => {
        console.error('Error unbanning user:', error);
      }
    });
  }

  viewUserDetails(user: User): void {
    // Navigate to user profile view with user data
    this.router.navigate(['/profile', user._id], { 
      state: { userData: user } 
    });
  }

  getUserOrganizationName(user: User): string {
    if (user.organizations && user.organizations.length > 0) {
      // Get the first organization name from the populated organization data
      const firstOrg = user.organizations[0];
      if (firstOrg.organization_id && typeof firstOrg.organization_id === 'object') {
        return firstOrg.organization_id.name || 'Unknown Organization';
      }
      return 'Unknown Organization';
    }
    return 'No Organization';
  }
}