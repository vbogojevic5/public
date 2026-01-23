import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { Location } from '@angular/common';
import { AuthService, User } from '../../services/auth.service';
import { OrganizationService, CreateOrganizationRequest } from '../../services/organization.service';
import { forkJoin, of } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';

interface Organization {
  id: string;
  name: string;
  industry: string;
  size: string;
  member_count?: number;
  status: string;
  role?: string;
}

interface EditForm {
  first_name: string;
  last_name: string;
  email: string;
  phone_number?: string;
  position?: string;
}

interface PasswordData {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css']
})
export class ProfileComponent implements OnInit {
  user: User | null = null;
  organizations: Organization[] = [];
  loading = false;
  showEditModal = false;
  showPasswordModal = false;
  showCreateOrganizationModal = false;
  
  editForm: EditForm = {
    first_name: '',
    last_name: '',
    email: '',
    phone_number: '',
    position: ''
  };
  
  passwordData: PasswordData = {
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  };

  // Custom messages
  customMessageSuccess: string | null = null;
  customMessageError: string | null = null;

  // Custom confirmation dialog
  showConfirmDialog = false;
  confirmMessage = '';
  confirmCallback: (() => void) | null = null;

  // Password form error states
  passwordErrors = {
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    general: ''
  };

  // Password validation state for real-time feedback
  passwordValidation = {
    length: false,
    number: false,
    special: false,
    letters: false,
    capital: false,
    isValid: false
  };

  // For viewing other users' profiles
  isViewingOtherProfile = false;
  isCurrentUserAdmin = false;
  viewedUserId: string | null = null;

  constructor(
    private authService: AuthService,
    private organizationService: OrganizationService,
    private router: Router,
    private route: ActivatedRoute,
    private formBuilder: FormBuilder,
    private location: Location
  ) {}

  ngOnInit(): void {
    // Check if we're viewing another user's profile
    this.route.params.subscribe(params => {
      if (params['userId']) {
        this.viewedUserId = params['userId'];
        this.isViewingOtherProfile = true;
        
        // Check if user data was passed via navigation state
        const navigation = this.router.getCurrentNavigation();
        if (navigation?.extras?.state?.['userData']) {
          this.user = navigation.extras.state['userData'];
          this.loading = false;
          console.log('Using passed user data:', this.user);
        } else {
          this.loadOtherUserProfile(params['userId']);
        }
      } else {
        this.isViewingOtherProfile = false;
        this.loadUserProfile();
      }
    });
    
    // Check if current user is admin
    const currentUser = this.authService.getCurrentUser();
    this.isCurrentUserAdmin = currentUser?.type === 'system_admin';
    
    if (!this.isViewingOtherProfile) {
      this.loadUserOrganizations();
    }
  }

  // Custom confirmation dialog methods
  showConfirmation(message: string, callback: () => void): void {
    this.confirmMessage = message;
    this.confirmCallback = callback;
    this.showConfirmDialog = true;
  }

  confirmAction(): void {
    if (this.confirmCallback) {
      this.confirmCallback();
    }
    this.closeConfirmDialog();
  }

  closeConfirmDialog(): void {
    this.showConfirmDialog = false;
    this.confirmMessage = '';
    this.confirmCallback = null;
  }

  // Show message in modal
  showMessage(message: string, isError: boolean = false): void {
    if (isError) {
      this.customMessageError = message;
      this.customMessageSuccess = null;
    } else {
      this.customMessageSuccess = message;
      this.customMessageError = null;
    }
    this.showConfirmDialog = true;
    this.confirmMessage = '';
    
    // Auto-close after 3 seconds
    setTimeout(() => {
      this.closeConfirmDialog();
    }, 3000);
  }

  // Clear messages after a delay
  clearMessages(): void {
    setTimeout(() => {
      this.customMessageSuccess = null;
      this.customMessageError = null;
    }, 5000);
  }

  loadUserProfile(): void {
    this.loading = true;
    this.user = this.authService.getCurrentUser();
    console.log('Current user data:', this.user);
    console.log('User avatar_url:', this.user?.avatar_url);
    if (this.user) {
      this.editForm = {
        first_name: this.user.first_name || '',
        last_name: this.user.last_name || '',
        email: this.user.email || ''
      };
    }
    this.loading = false;
  }

  loadOtherUserProfile(userId: string): void {
    this.loading = true;
    console.log('Loading user profile for ID:', userId);
    
    // Since individual user endpoint doesn't exist, get all users and find the specific one
    this.authService.getAllUsers({ page: 1, limit: 1000 }).subscribe({
      next: (response) => {
        console.log('All users API response:', response);
        if (response.success && response.data.users) {
          // Find the user by ID
          const foundUser = response.data.users.find(user => user._id === userId);
          if (foundUser) {
            this.user = foundUser;
            console.log('Found user:', foundUser);
          } else {
            console.warn('User not found in users list');
            this.loadMockUserData(userId);
          }
        } else {
          console.warn('Failed to load users list');
          this.loadMockUserData(userId);
        }
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading users from API:', error);
        // Fallback to mock data if API fails
        this.loadMockUserData(userId);
        this.loading = false;
      }
    });
  }

  private loadMockUserData(userId: string): void {
    // Mock implementation - create a sample user for demonstration
    this.user = {
      _id: userId,
      first_name: 'John',
      last_name: 'Doe',
      username: 'johndoe',
      email: 'john.doe@example.com',
      type: 'user',
      organizations: [],
      settings: {
        theme: 'light',
        notifications: {
          email: true,
          push: true,
          task_assignments: true,
          project_updates: true,
          mentions: true
        },
        last_accessed_organizations: []
      },
      date_of_birth: '1990-01-01',
      start_date: '2023-01-01',
      phone_number: '+1234567890',
      department: 'Engineering',
      position: 'Software Developer',
      is_active: true,
      last_login: '2024-01-15T10:30:00Z',
      created_at: '2023-01-01T00:00:00Z',
      updated_at: '2024-01-15T10:30:00Z'
    };
  }

  loadUserOrganizations(): void {
    if (this.isAdmin()) {
      return; // Admins don't have organizations
    }
    
    this.loading = true;
    
    // Get organizations from current user data
    if (this.user && this.user.organizations) {
      // Use the organization data directly from user.organizations
      this.organizations = this.user.organizations.map((org: any) => {
        // Check if organization_id is an object or string
        const orgData = typeof org.organization_id === 'object' ? org.organization_id : null;
        const orgId = typeof org.organization_id === 'string' ? org.organization_id : org.organization_id._id;
        
        return {
          id: orgId,
          name: orgData?.name || `Organization ${orgId}`,
          industry: orgData?.industry || 'Not specified',
          size: orgData?.size || 'Not specified',
          member_count: orgData?.member_count,
          status: orgData?.approved ? 'active' : 'pending',
          role: org.role
        };
      });
      
      this.loading = false;
    } else {
      // Fallback: try to get from auth service
      this.authService.getUserOrganizations().subscribe({
        next: (orgs) => {
          this.organizations = orgs;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading organizations:', error);
          this.organizations = []; // Set empty array instead of undefined
          this.loading = false;
        }
      });
    }
  }

  isAdmin(): boolean {
    return this.user?.type === 'system_admin';
  }

  getInitials(): string {
    if (!this.user) return 'U';
    const first = this.user.first_name?.charAt(0) || '';
    const last = this.user.last_name?.charAt(0) || '';
    return (first + last).toUpperCase() || this.user.email?.charAt(0).toUpperCase() || 'U';
  }

  getUserRole(): string {
    if (!this.user) return 'User';
    switch (this.user.type) {
      case 'system_admin':
        return 'System Administrator';
      case 'user':
        return 'User';
      default:
        return 'User';
    }
  }

  editProfile(): void {
    if (this.user) {
      this.editForm = {
        first_name: this.user.first_name || '',
        last_name: this.user.last_name || '',
        email: this.user.email || '',
        phone_number: this.user.phone_number || '',
        position: this.user.position || ''
      };
    }
    this.showEditModal = true;
  }

  closeEditModal(): void {
    this.showEditModal = false;
    this.editForm = {
      first_name: this.user?.first_name || '',
      last_name: this.user?.last_name || '',
      email: this.user?.email || '',
      phone_number: this.user?.phone_number || '',
      position: this.user?.position || ''
    };
  }

  saveProfile(): void {
    if (!this.user) return;
    
    this.loading = true;
    this.authService.updateProfile(this.editForm).subscribe({
      next: (response) => {
        if (response.success && response.data) {
          this.user = response.data.user;
        }
        this.showEditModal = false;
        this.loading = false;
        // Show success message
      },
      error: (error) => {
        console.error('Error updating profile:', error);
        this.loading = false;
        // Show error message
      }
    });
  }

  onAvatarSelected(event: any): void {
    const file = event.target.files?.[0];
    if (!file || !this.user) return;

    // Validate file type
    if (!file.type.match('image.*')) {
      alert('Please select a valid image file');
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      alert('Image size must be less than 5MB');
      return;
    }

    // Upload avatar
    this.loading = true;
    this.authService.uploadAvatar(file).subscribe({
      next: (response) => {
        if (response.success) {
          this.user!.avatar_url = response.data.avatar_url;
          this.loading = false;
        }
      },
      error: (error) => {
        this.loading = false;
        alert('Error uploading avatar');
      }
    });
  }

  changePassword(): void {
    this.showPasswordModal = true;
  }

  closePasswordModal(): void {
    this.showPasswordModal = false;
    this.passwordData = {
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    };
    this.clearPasswordErrors();
    // Reset password validation state
    this.passwordValidation = {
      length: false,
      number: false,
      special: false,
      letters: false,
      capital: false,
      isValid: false
    };
  }

  savePassword(): void {
    // Clear previous errors
    this.clearPasswordErrors();
    
    // Validate form
    if (!this.validatePasswordForm()) {
      return;
    }
    
    this.loading = true;
    this.authService.changePassword({
      currentPassword: this.passwordData.currentPassword,
      newPassword: this.passwordData.newPassword
    }).subscribe({
      next: (response) => {
        this.loading = false;
        this.showPasswordModal = false;
        this.passwordData = {
          currentPassword: '',
          newPassword: '',
          confirmPassword: ''
        };
        this.clearPasswordErrors();
        // Show success message - you could add a toast notification here
        console.log('Password changed successfully');
      },
      error: (error) => {
        this.loading = false;
        console.error('Error changing password:', error);
        
        // Handle specific error messages from backend
        if (error.error && error.error.message) {
          if (error.error.message.includes('Current password is incorrect')) {
            this.passwordErrors.currentPassword = 'Current password is incorrect';
          } else if (error.error.message.includes('New password must be at least 6 characters')) {
            this.passwordErrors.newPassword = 'New password must be at least 6 characters long';
          } else {
            this.passwordErrors.general = error.error.message;
          }
        } else {
          this.passwordErrors.general = 'An error occurred while changing password. Please try again.';
        }
      }
    });
  }

  validatePasswordForm(): boolean {
    let isValid = true;
    
    // Clear previous errors
    this.clearPasswordErrors();
    
    // Validate current password
    if (!this.passwordData.currentPassword.trim()) {
      this.passwordErrors.currentPassword = 'Current password is required';
      isValid = false;
    }
    
    // Validate new password using the comprehensive validator
    if (!this.passwordData.newPassword.trim()) {
      this.passwordErrors.newPassword = 'New password is required';
      isValid = false;
    } else {
      const passwordErrors = this.passwordValidator({ value: this.passwordData.newPassword });
      if (passwordErrors) {
        if (passwordErrors['minlength']) {
          this.passwordErrors.newPassword = 'New password must be at least 8 characters long';
        } else if (passwordErrors['noNumber']) {
          this.passwordErrors.newPassword = 'New password must contain at least 1 number';
        } else if (passwordErrors['noSpecialChar']) {
          this.passwordErrors.newPassword = 'New password must contain at least 1 special character';
        } else if (passwordErrors['insufficientLetters']) {
          this.passwordErrors.newPassword = 'New password must contain at least 3 letters';
        } else if (passwordErrors['noCapitalLetter']) {
          this.passwordErrors.newPassword = 'New password must contain at least 1 capital letter';
        }
        isValid = false;
      }
    }
    
    // Validate confirm password
    if (!this.passwordData.confirmPassword.trim()) {
      this.passwordErrors.confirmPassword = 'Please confirm your new password';
      isValid = false;
    } else if (this.passwordData.newPassword !== this.passwordData.confirmPassword) {
      this.passwordErrors.confirmPassword = 'Passwords do not match';
      isValid = false;
    }
    
    return isValid;
  }

  clearPasswordErrors(): void {
    this.passwordErrors = {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
      general: ''
    };
  }

  // Password validator method (same as register component)
  passwordValidator(control: any) {
    if (!control.value) return null;
    
    const password = control.value;
    const errors: any = {};
    
    // At least 8 characters
    if (password.length < 8) {
      errors['minlength'] = { requiredLength: 8, actualLength: password.length };
    }
    
    // At least 1 number
    if (!/\d/.test(password)) {
      errors['noNumber'] = true;
    }
    
    // At least 1 special character
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
      errors['noSpecialChar'] = true;
    }
    
    // At least 3 letters
    const letterCount = (password.match(/[a-zA-Z]/g) || []).length;
    if (letterCount < 3) {
      errors['insufficientLetters'] = true;
    }
    
    // At least 1 capital letter
    if (!/[A-Z]/.test(password)) {
      errors['noCapitalLetter'] = true;
    }
    
    return Object.keys(errors).length > 0 ? errors : null;
  }

  // Real-time password validation
  validatePasswordRealTime(password: string): void {
    this.passwordValidation = {
      length: password.length >= 8,
      number: /\d/.test(password),
      special: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password),
      letters: (password.match(/[a-zA-Z]/g) || []).length >= 3,
      capital: /[A-Z]/.test(password),
      isValid: false
    };
    
    // Check if all requirements are met
    this.passwordValidation.isValid = 
      this.passwordValidation.length &&
      this.passwordValidation.number &&
      this.passwordValidation.special &&
      this.passwordValidation.letters &&
      this.passwordValidation.capital;
  }

  deleteProfile(): void {
    this.showConfirmation('Are you sure you want to delete your profile? This action cannot be undone.', () => this.performDeleteProfile());
  }

  performDeleteProfile(): void {
    this.loading = true;
    this.authService.deleteProfile().subscribe({
      next: () => {
        this.authService.logout();
        this.router.navigate(['/login']);
      },
      error: (error) => {
        console.error('Error deleting profile:', error);
        this.loading = false;
        // Show error message
      }
    });
  }

  deleteUser(): void {
    if (!this.viewedUserId) return;
    
    this.showConfirmation(`Are you sure you want to delete this user's profile? This action cannot be undone.`, () => this.performDeleteUser());
  }

  performDeleteUser(): void {
    if (!this.viewedUserId) return;
    
    this.loading = true;
    // this.authService.deleteUser(this.viewedUserId).subscribe({
    //   next: () => {
    //     this.loading = false;
    //     this.router.navigate(['/admin/users']);
    //   },
    //   error: (error) => {
    //     console.error('Error deleting user:', error);
    //     this.loading = false;
    //   }
    // });
    
    // Mock implementation
    console.log('Deleting user with ID:', this.viewedUserId);
    this.loading = false;
    this.router.navigate(['/admin/users']);
  }

  goBack(): void {
    this.location.back();
  }

  viewOrganization(org: Organization): void {
    this.router.navigate(['/organizations', org.id]);
  }

  leaveOrganization(org: Organization): void {
    this.showConfirmation(`Are you sure you want to leave "${org.name}"?`, () => this.performLeaveOrganization(org));
  }

  performLeaveOrganization(org: Organization): void {
    this.loading = true;
    this.authService.leaveOrganization(org.id).subscribe({
      next: () => {
        // Refresh user data to get updated organizations
        this.authService.refreshUserData().subscribe({
          next: (updatedUser) => {
            // Reload organizations list
            this.loadUserOrganizations();
            
            // Check if user has no organizations left and navigate to dashboard
            if (!updatedUser.organizations || updatedUser.organizations.length === 0) {
              this.router.navigate(['/dashboard']);
            }
            
            this.loading = false;
            console.log('Successfully left organization');
          },
          error: (error) => {
            console.error('Error refreshing user data:', error);
            this.loading = false;
            // Fallback: reload organizations and check current user
            this.loadUserOrganizations();
            const currentUser = this.authService.getCurrentUser();
            if (!currentUser || !currentUser.organizations || currentUser.organizations.length === 0) {
              this.router.navigate(['/dashboard']);
            }
          }
        });
      },
      error: (error) => {
        console.error('Error leaving organization:', error);
        this.loading = false;
        // Show error message
        this.showMessage('Error leaving organization. Please try again.', true);
      }
    });
  }


  openCreateOrganizationModal(): void {
    this.showCreateOrganizationModal = true;
  }

  closeCreateOrganizationModal(): void {
    this.showCreateOrganizationModal = false;
  }

  onOrganizationCreated(organization: any): void {
    console.log('Organization created:', organization);
    // Refresh user data to get updated organizations
    this.authService.refreshUserData();
    // Reload organizations
    this.loadUserOrganizations();
  }
}