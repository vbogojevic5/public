import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService, User } from '../../services/auth.service';

interface Organization {
  _id: string;
  name: string;
  industry?: string;
  size: string;
  memberCount?: number;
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

@Component({
  selector: 'app-admin-organizations',
  templateUrl: './admin-organizations.component.html',
  styleUrls: ['./admin-organizations.component.css']
})
export class AdminOrganizationsComponent implements OnInit {
  currentUser: User | null = null;
  organizations: Organization[] = [];
  
  // Search and pagination
  searchTerm = '';
  currentPage = 1;
  pageSize = 10;
  totalOrganizations = 0;
  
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
    
    this.loadOrganizations();
  }

  loadOrganizations(): void {
    console.log('Loading organizations with params:', { 
      page: this.currentPage,
      limit: this.pageSize,
      search: this.searchTerm
    });
    
    this.authService.getAllOrganizationsAdmin({
      page: this.currentPage,
      limit: this.pageSize,
      search: this.searchTerm
    }).subscribe({
      next: (response) => {
        console.log('Organizations response:', response);
        if (response.success) {
          this.organizations = response.data.organizations || [];
          this.totalOrganizations = response.data.pagination.total;
          console.log('Organizations loaded:', this.organizations);
          console.log('First organization details:', this.organizations[0]);
        } else {
          console.warn('API returned success: false', response);
          this.organizations = [];
          this.totalOrganizations = 0;
        }
      },
      error: (error) => {
        console.error('Error loading organizations:', error);
        this.organizations = [];
        this.totalOrganizations = 0;
      }
    });
  }

  onSearch(): void {
    this.currentPage = 1;
    this.loadOrganizations();
  }

  refreshOrganizations(): void {
    this.loadOrganizations();
  }

  previousPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.loadOrganizations();
    }
  }

  nextPage(): void {
    if (this.currentPage * this.pageSize < this.totalOrganizations) {
      this.currentPage++;
      this.loadOrganizations();
    }
  }

  approveOrganization(orgId: string): void {
    this.authService.approveOrganization(orgId).subscribe({
      next: (response) => {
        if (response.success) {
          this.loadOrganizations();
        }
      },
      error: (error) => {
        console.error('Error approving organization:', error);
      }
    });
  }

  rejectOrganization(orgId: string): void {
    this.authService.rejectOrganization(orgId).subscribe({
      next: (response) => {
        if (response.success) {
          this.loadOrganizations();
        }
      },
      error: (error) => {
        console.error('Error rejecting organization:', error);
      }
    });
  }

  viewOrganizationDetails(org: Organization): void {
    // TODO: Implement organization details modal or navigation
    console.log('Viewing organization details:', org);
  }

  blockOrganization(orgId: string): void {
    if (confirm('Are you sure you want to block this organization? This will prevent all members from accessing it.')) {
      this.authService.blockOrganization(orgId).subscribe({
        next: (response) => {
          if (response.success) {
            this.loadOrganizations();
          }
        },
        error: (error) => {
          console.error('Error blocking organization:', error);
        }
      });
    }
  }

  deleteOrganization(orgId: string, orgName: string): void {
    if (confirm(`Are you sure you want to delete "${orgName}"? This will permanently delete the organization and ALL associated data (tasks, projects, messages, etc.). This action cannot be undone.`)) {
      this.authService.deleteOrganization(orgId).subscribe({
        next: (response) => {
          if (response.success) {
            this.loadOrganizations();
          }
        },
        error: (error) => {
          console.error('Error deleting organization:', error);
        }
      });
    }
  }
}