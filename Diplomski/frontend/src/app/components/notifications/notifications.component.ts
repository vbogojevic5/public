import { Component, OnInit, OnDestroy, Input, Output, EventEmitter, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { NotificationService } from '../../services/notification.service';
import { AuthService } from '../../services/auth.service';
import { Notification } from '../../models/notification.model';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './notifications.component.html',
  styleUrls: ['./notifications.component.css']
})
export class NotificationsComponent implements OnInit, OnDestroy {
  @Input() showDropdown = false;
  @Output() closeDropdown = new EventEmitter<void>();

  notifications: Notification[] = [];
  unreadCount = 0;
  isLoading = false;
  isProcessing: { [key: string]: boolean } = {};

  private subscriptions: Subscription[] = [];

  constructor(
    private notificationService: NotificationService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadNotifications();
    this.loadUnreadCount();
    
    // Start polling for new notifications (every 20 seconds)
    this.notificationService.startPolling(20000);
    
    // Subscribe to real-time notification updates
    const notificationsSub = this.notificationService.notifications$.subscribe(notifications => {
      this.notifications = notifications.slice(0, 5); // Only show latest 5
    });
    this.subscriptions.push(notificationsSub);
    
    // Subscribe to real-time unread count updates
    const unreadCountSub = this.notificationService.unreadCount$.subscribe(count => {
      this.unreadCount = count;
    });
    this.subscriptions.push(unreadCountSub);
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
    // Stop polling when component is destroyed
    this.notificationService.stopPolling();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.notifications-dropdown') && !target.closest('.notification-button')) {
      this.closeDropdown.emit();
    }
  }

  loadNotifications(): void {
    this.isLoading = true;
    this.notificationService.refreshNotifications(5);
    this.isLoading = false;
  }

  loadUnreadCount(): void {
    const sub = this.notificationService.getUnreadCount().subscribe({
      next: (count) => {
        this.unreadCount = count;
      },
      error: (error) => {
        console.error('Error loading unread count:', error);
      }
    });
    this.subscriptions.push(sub);
  }

  refreshNotifications(): void {
    this.notificationService.refreshNotifications(5);
  }

  markAllAsRead(): void {
    const sub = this.notificationService.markAllAsRead().subscribe({
      next: () => {
        // Update all notifications to read status immediately
        this.notifications = this.notifications.map(n => ({
          ...n,
          is_read: true,
          read_at: new Date()
        }));
        this.unreadCount = 0;
      },
      error: (error) => {
        console.error('Error marking all as read:', error);
      }
    });
    this.subscriptions.push(sub);
  }

  toggleReadStatus(notification: Notification): void {
    this.isProcessing[notification._id] = true;
    
    const action = notification.is_read ? 'markAsUnread' : 'markAsRead';
    const sub = this.notificationService[action](notification._id).subscribe({
      next: () => {
        this.isProcessing[notification._id] = false;
        this.updateUnreadCount();
      },
      error: (error) => {
        console.error(`Error ${action}:`, error);
        this.isProcessing[notification._id] = false;
      }
    });
    this.subscriptions.push(sub);
  }

  deleteNotification(notificationId: string): void {
    this.isProcessing[notificationId] = true;
    
    const sub = this.notificationService.deleteNotification(notificationId).subscribe({
      next: () => {
        this.isProcessing[notificationId] = false;
        // Remove the notification from the local array
        this.notifications = this.notifications.filter(n => n._id !== notificationId);
        this.updateUnreadCount();
      },
      error: (error) => {
        console.error('Error deleting notification:', error);
        this.isProcessing[notificationId] = false;
      }
    });
    this.subscriptions.push(sub);
  }

  handleInvitationAction(notificationId: string, action: 'accept' | 'decline'): void {
    this.isProcessing[notificationId] = true;
    
    const sub = this.notificationService.handleNotificationAction({
      notificationId,
      action
    }).subscribe({
      next: () => {
        this.isProcessing[notificationId] = false;
        // Remove the notification from the local array
        this.notifications = this.notifications.filter(n => n._id !== notificationId);
        
        // If invitation was accepted, refresh user data to get updated organizations
        if (action === 'accept') {
          this.authService.refreshUserData().subscribe({
            next: (updatedUser) => {
              console.log('User data refreshed after accepting invitation');
              // If user now has organizations, navigate to dashboard to show organization content
              if (updatedUser.organizations && updatedUser.organizations.length > 0) {
                this.router.navigate(['/dashboard']);
              }
            },
            error: (error) => {
              console.error('Error refreshing user data:', error);
              // Fallback: check current user and navigate if needed
              const currentUser = this.authService.getCurrentUser();
              if (currentUser && currentUser.organizations && currentUser.organizations.length > 0) {
                this.router.navigate(['/dashboard']);
              }
            }
          });
        }
        
        // Show success message
        const message = action === 'accept' ? 'Invitation accepted successfully!' : 'Invitation declined.';
        // You can add a toast service here
        console.log(message);
      },
      error: (error) => {
        console.error(`Error ${action}ing invitation:`, error);
        this.isProcessing[notificationId] = false;
      }
    });
    this.subscriptions.push(sub);
  }

  viewAllNotifications(): void {
    this.closeDropdown.emit();
    this.router.navigate(['/notifications']);
  }

  getNotificationIcon(type: string): string {
    return this.notificationService.getNotificationIcon(type);
  }

  isInvitationProcessed(notification: Notification): boolean {
    return notification.type === 'invitation_accepted' || notification.type === 'invitation_declined';
  }


  formatTime(date: Date | string): string {
    const now = new Date();
    const notificationDate = new Date(date);
    const diffInSeconds = Math.floor((now.getTime() - notificationDate.getTime()) / 1000);

    if (diffInSeconds < 60) {
      return 'Just now';
    } else if (diffInSeconds < 3600) {
      const minutes = Math.floor(diffInSeconds / 60);
      return `${minutes}m ago`;
    } else if (diffInSeconds < 86400) {
      const hours = Math.floor(diffInSeconds / 3600);
      return `${hours}h ago`;
    } else if (diffInSeconds < 604800) {
      const days = Math.floor(diffInSeconds / 86400);
      return `${days}d ago`;
    } else {
      return notificationDate.toLocaleDateString();
    }
  }

  trackByNotificationId(index: number, notification: Notification): string {
    return notification._id;
  }

  private updateUnreadCount(): void {
    this.unreadCount = this.notifications.filter(n => !n.is_read).length;
  }
}
