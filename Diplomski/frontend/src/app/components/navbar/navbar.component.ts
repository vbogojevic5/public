import { Component, OnInit, OnDestroy, HostListener, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService, User } from '../../services/auth.service';
import { UserService, UserProfile } from '../../services/user.service';
import { ThemeService } from '../../services/theme.service';
import { NotificationService } from '../../services/notification.service';
import { CurrentOrganizationService } from '../../services/current-organization.service';
import { NotificationsComponent } from '../notifications/notifications.component';
import { Observable, Subscription, BehaviorSubject } from 'rxjs';
import { map } from 'rxjs/operators';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, NotificationsComponent],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent implements OnInit, OnDestroy {
  currentUser$: Observable<User | null>;
  isDarkTheme$: Observable<boolean>;
  showProfileDropdown = false;
  showNotificationsDropdown = false;
  showOrganizationDropdown = false;
  unreadCount = 0;
  hasUrgentNotifications = false;
  userProfile$ = new BehaviorSubject<UserProfile | null>(null);


  private subscriptions: Subscription[] = [];

  // Event handler for organization changes
  private organizationChangeHandler = (event: any) => {
    // Refresh user profile to get updated organization data
    this.loadUserProfile();
    // Close the organization dropdown
    this.showOrganizationDropdown = false;
  };

  constructor(
    private authService: AuthService,
    private userService: UserService,
    private themeService: ThemeService,
    @Inject(NotificationService) private notificationService: NotificationService,
    private currentOrganizationService: CurrentOrganizationService,
    private router: Router
  ) {
    this.currentUser$ = this.authService.currentUser$;
    this.isDarkTheme$ = this.themeService.currentTheme$.pipe(
      map(theme => theme === 'dark')
    );
  }

  ngOnInit(): void {
    this.loadNotificationCount();
    
    // Start polling for new notifications (every 20 seconds)
    this.notificationService.startPolling(20000);
    
    // Subscribe to real-time unread count updates
    const unreadCountSub = this.notificationService.unreadCount$.subscribe(count => {
      this.unreadCount = count;
    });
    this.subscriptions.push(unreadCountSub);
    
    // Subscribe to current user changes to update organization picker
    const currentUserSub = this.currentUser$.subscribe(user => {
      if (user) {
        // Update userProfile$ when currentUser$ changes
        this.userProfile$.next(user as any);
      }
    });
    this.subscriptions.push(currentUserSub);
    
    // Load user profile for organization picker
    if (this.authService.isAuthenticated()) {
      this.loadUserProfile();
    }

    // Listen for organization changes to refresh user profile
    window.addEventListener('organizationChanged', this.organizationChangeHandler);
  }


  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
    // Stop polling when component is destroyed
    this.notificationService.stopPolling();
    // Clean up event listeners
    window.removeEventListener('organizationChanged', this.organizationChangeHandler);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.user-profile')) {
      this.showProfileDropdown = false;
    }
    if (!target.closest('.notifications-container')) {
      this.showNotificationsDropdown = false;
    }
    if (!target.closest('.organization-picker')) {
      this.showOrganizationDropdown = false;
    }
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  toggleProfileDropdown(): void {
    this.showProfileDropdown = !this.showProfileDropdown;
    this.showNotificationsDropdown = false;
  }

  toggleNotificationsDropdown(): void {
    this.showNotificationsDropdown = !this.showNotificationsDropdown;
    this.showProfileDropdown = false;
  }

  closeNotificationsDropdown(): void {
    this.showNotificationsDropdown = false;
  }

  loadNotificationCount(): void {
    // Subscribe to notifications to check for urgent ones
    const notificationsSub = this.notificationService.notifications$.subscribe({
      next: (notifications) => {
        this.hasUrgentNotifications = notifications.some(n => 
          !n.is_read
        );
      }
    });
    this.subscriptions.push(notificationsSub);
  }

  navigateToDashboard(): void {
    this.showProfileDropdown = false;
    this.currentUser$.subscribe(user => {
      if (user?.type === 'system_admin') {
        this.router.navigate(['/admin/dashboard']);
      } else {
        this.router.navigate(['/dashboard']);
      }
    });
  }

  navigateToProfile(): void {
    this.showProfileDropdown = false;
    this.router.navigate(['/profile']);
  }

  navigateToNotifications(): void {
    this.showProfileDropdown = false;
    this.router.navigate(['/notifications']);
  }

  navigateToSettings(): void {
    this.showProfileDropdown = false;
    this.router.navigate(['/settings']);
  }

  logout(): void {
    this.showProfileDropdown = false;
    console.log('Logout initiated');
    
    this.authService.logout().subscribe({
      next: (response) => {
        console.log('Logout successful:', response);
        // Clear local storage
        localStorage.removeItem('currentUser');
        // Navigate to login page
        console.log('Navigating to login page');
        this.router.navigate(['/login']).then(success => {
          console.log('Navigation result:', success);
        });
      },
      error: (error) => {
        console.error('Logout error:', error);
        // Even if logout fails on server, clear local data and navigate
        localStorage.removeItem('currentUser');
        console.log('Navigating to login page after error');
        this.router.navigate(['/login']).then(success => {
          console.log('Navigation result after error:', success);
        });
      }
    });
  }

  // Organization picker methods
  loadUserProfile(): void {
    this.userService.getUserProfile().subscribe({
      next: (response) => {
        this.userProfile$.next(response.data.user);
      },
      error: (error) => {
        console.error('Error loading user profile:', error);
      }
    });
  }

  getCurrentOrganization(): any {
    const profile = this.userProfile$.value;
    const activeOrgId = this.currentOrganizationService.getCurrentOrganizationId();
    
    if (!activeOrgId || !profile?.organizations) return null;
    
    // Find the organization object that matches the active organization ID
    const activeOrg = profile.organizations.find(org => {
      if (typeof org.organization_id === 'string') {
        return org.organization_id === activeOrgId;
      } else {
        return (org.organization_id as any)._id === activeOrgId;
      }
    });
    
    return activeOrg ? activeOrg.organization_id : null;
  }

  getCurrentOrganizationRole(): string {
    const profile = this.userProfile$.value;
    const activeOrgId = this.currentOrganizationService.getCurrentOrganizationId();
    if (!activeOrgId || !profile?.organizations) return '';
    
    const membership = profile.organizations.find(org => {
      if (typeof org.organization_id === 'string') {
        return org.organization_id === activeOrgId;
      } else {
        return (org.organization_id as any)._id === activeOrgId;
      }
    });
    return membership?.role || '';
  }

  getAvailableOrganizations(): any[] {
    const profile = this.userProfile$.value;
    return profile?.organizations || [];
  }

  switchOrganization(organizationId: string): void {
    this.userService.setActiveOrganization(organizationId).subscribe({
      next: (response) => {
        this.currentOrganizationService.setCurrentOrganizationId(organizationId);
        
        this.authService.refreshUserData().subscribe({
          next: (updatedUser) => {
            console.log('Organization switched successfully, user data refreshed');
            this.userProfile$.next(updatedUser as any);
            
            window.dispatchEvent(new CustomEvent('organizationChanged', { 
              detail: { organizationId, user: updatedUser } 
            }));
            window.location.reload();
          },
          error: (error) => {
            console.error('Error refreshing user data after organization switch:', error);
            window.location.reload();
          }
        });
      },
      error: (error) => {
        console.error('Error switching organization:', error);
      }
    });
  }

  toggleOrganizationDropdown(): void {
    this.showOrganizationDropdown = !this.showOrganizationDropdown;
    this.showProfileDropdown = false;
    this.showNotificationsDropdown = false;
  }

  isSystemAdmin(): boolean {
    const currentUser = this.authService.getCurrentUser();
    return currentUser?.type === 'system_admin';
  }
}
