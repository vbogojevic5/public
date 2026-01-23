import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService, User } from '../../services/auth.service';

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
  selector: 'app-admin-pending-requests',
  templateUrl: './admin-pending-requests.component.html',
  styleUrls: ['./admin-pending-requests.component.css']
})
export class AdminPendingRequestsComponent implements OnInit {
  currentUser: User | null = null;
  pendingRequests: PendingRequest[] = [];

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
    
    this.loadPendingRequests();
  }

  loadPendingRequests(): void {
    this.authService.getPendingOrganizations().subscribe({
      next: (response) => {
        if (response.success) {
          // Transform organizations to pending requests format
          this.pendingRequests = response.data.organizations.map(org => ({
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

  refreshPendingRequests(): void {
    this.loadPendingRequests();
  }

  approveRequest(requestId: string): void {
    this.authService.approveOrganization(requestId).subscribe({
      next: (response) => {
        if (response.success) {
          // Remove from pending requests
          this.pendingRequests = this.pendingRequests.filter(req => req._id !== requestId);
        }
      },
      error: (error) => {
        console.error('Error approving request:', error);
      }
    });
  }

  rejectRequest(requestId: string): void {
    this.authService.rejectOrganization(requestId).subscribe({
      next: (response) => {
        if (response.success) {
          // Remove from pending requests
          this.pendingRequests = this.pendingRequests.filter(req => req._id !== requestId);
        }
      },
      error: (error) => {
        console.error('Error rejecting request:', error);
      }
    });
  }
}