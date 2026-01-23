import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ThemeService } from '../../services/theme.service';

interface OrganizationInvitation {
  _id: string;
  organization_id: string;
  organization_name: string;
  invited_by: string;
  invited_by_name: string;
  role: 'manager' | 'employee';
  is_team_manager: boolean;
  message?: string;
  expires_at: string;
  created_at: string;
}

@Component({
  selector: 'app-organization-setup',
  templateUrl: './organization-setup.component.html',
  styleUrls: ['./organization-setup.component.css']
})
export class OrganizationSetupComponent implements OnInit {
  organizationForm: FormGroup;
  invitations: OrganizationInvitation[] = [];
  
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  
  pendingUserId = '';
  pendingUserEmail = '';

  constructor(
    private formBuilder: FormBuilder,
    private authService: AuthService,
    public themeService: ThemeService,
    private router: Router
  ) {
    this.organizationForm = this.formBuilder.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      description: [''],
      industry: [''],
      size: ['1-10', [Validators.required]]
    });
  }

  ngOnInit(): void {
    // Check if user is already authenticated
    if (this.authService.isAuthenticated()) {
      this.router.navigate(['/dashboard']);
      return;
    }

    // Get pending user data from session storage
    this.pendingUserId = sessionStorage.getItem('pendingUserId') || '';
    this.pendingUserEmail = sessionStorage.getItem('pendingUserEmail') || '';

    if (!this.pendingUserId || !this.pendingUserEmail) {
      // Redirect to registration if no pending user data
      this.router.navigate(['/register']);
      return;
    }

    // Load pending invitations for this email
    this.loadInvitations();
  }

  loadInvitations(): void {
    // Call API to get invitations by email
    this.authService.getInvitationsByEmail(this.pendingUserEmail).subscribe({
      next: (response) => {
        if (response.success) {
          this.invitations = response.data.invitations;
        }
      },
      error: (error) => {
        console.error('Error loading invitations:', error);
        // Don't show error to user, just log it
      }
    });
  }

  onCreateOrganization(): void {
    if (this.organizationForm.valid) {
      this.isLoading = true;
      this.errorMessage = '';

      const organizationData = {
        user_id: this.pendingUserId,
        organization_data: this.organizationForm.value
      };

      // Use organization service to create organization
      this.authService.createOrganization(this.organizationForm.value).subscribe({
        next: (response) => {
          this.isLoading = false;
          if (response.success) {
            this.successMessage = 'Organization created! Your account is pending approval.';
            // Clear session storage
            sessionStorage.removeItem('pendingUserId');
            sessionStorage.removeItem('pendingUserEmail');
            // Redirect to login after 3 seconds
            setTimeout(() => {
              this.router.navigate(['/login']);
            }, 3000);
          } else {
            this.errorMessage = response.message;
          }
        },
        error: (error) => {
          this.isLoading = false;
          this.errorMessage = error.error?.message || 'Failed to create organization. Please try again.';
        }
      });
    } else {
      this.markFormGroupTouched(this.organizationForm);
    }
  }

  onAcceptInvitation(invitation: OrganizationInvitation): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.authService.acceptInvitation(invitation._id, this.pendingUserId).subscribe({
      next: (response) => {
        this.isLoading = false;
        if (response.success) {
          this.successMessage = `Successfully joined ${invitation.organization_name}!`;
          
          // Refresh user data to get updated organizations
          this.authService.refreshUserData().subscribe({
            next: (updatedUser) => {
              console.log('User data refreshed after accepting invitation');
              // Clear session storage and redirect
              sessionStorage.removeItem('pendingUserId');
              sessionStorage.removeItem('pendingUserEmail');
              setTimeout(() => {
                this.router.navigate(['/login']);
              }, 2000);
            },
            error: (error) => {
              console.error('Error refreshing user data:', error);
              // Still redirect even if refresh fails
              sessionStorage.removeItem('pendingUserId');
              sessionStorage.removeItem('pendingUserEmail');
              setTimeout(() => {
                this.router.navigate(['/login']);
              }, 2000);
            }
          });
        } else {
          this.errorMessage = response.message;
        }
      },
      error: (error) => {
        this.isLoading = false;
        this.errorMessage = error.error?.message || 'Failed to accept invitation. Please try again.';
      }
    });
  }

  onDeclineInvitation(invitation: OrganizationInvitation): void {
    this.authService.declineInvitation(invitation._id).subscribe({
      next: (response) => {
        if (response.success) {
          // Remove from local array
          this.invitations = this.invitations.filter(inv => inv._id !== invitation._id);
        } else {
          this.errorMessage = response.message;
        }
      },
      error: (error) => {
        this.errorMessage = error.error?.message || 'Failed to decline invitation. Please try again.';
      }
    });
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  private markFormGroupTouched(form: FormGroup): void {
    Object.keys(form.controls).forEach(key => {
      const control = form.get(key);
      control?.markAsTouched();
    });
  }

  getFieldError(fieldName: string): string {
    const field = this.organizationForm.get(fieldName);
    if (field?.errors && field.touched) {
      if (field.errors['required']) {
        return `${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)} is required`;
      }
      if (field.errors['minlength']) {
        const minLength = field.errors['minlength'].requiredLength;
        return `${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)} must be at least ${minLength} characters long`;
      }
    }
    return '';
  }
}