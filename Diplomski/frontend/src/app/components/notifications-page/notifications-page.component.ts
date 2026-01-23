import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { NotificationService } from '../../services/notification.service';
import { AuthService } from '../../services/auth.service';
import { Notification } from '../../models/notification.model';

@Component({
  selector: 'app-notifications-page',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './notifications-page.component.html',
  styleUrls: ['./notifications-page.component.css']
})
export class NotificationsPageComponent implements OnInit, OnDestroy {
  notifications: Notification[] = [];
  unreadCount = 0;
  totalCount = 0;
  isLoading = false;
  isLoadingMore = false;
  hasMoreNotifications = true;
  isProcessing: { [key: string]: boolean } = {};

  private subscriptions: Subscription[] = [];
  private currentPage = 1;
  private pageSize = 20;

  constructor(
    private notificationService: NotificationService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadNotifications();
    this.loadUnreadCount();
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  loadNotifications(): void {
    this.isLoading = true;
    this.currentPage = 1;
    
    const sub = this.notificationService.getNotifications({ 
      limit: this.pageSize,
      offset: 0
    }).subscribe({
      next: (response) => {
        if (response.success) {
          this.notifications = response.data.notifications;
          this.totalCount = response.data.pagination?.total || this.notifications.length;
          this.hasMoreNotifications = this.notifications.length < this.totalCount;
        }
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading notifications:', error);
        this.isLoading = false;
      }
    });
    this.subscriptions.push(sub);
  }

  loadMoreNotifications(): void {
    if (this.isLoadingMore || !this.hasMoreNotifications) return;

    this.isLoadingMore = true;
    this.currentPage++;

    const sub = this.notificationService.getNotifications({
      limit: this.pageSize,
      offset: (this.currentPage - 1) * this.pageSize
    }).subscribe({
      next: (response) => {
        if (response.success) {
          this.notifications = [...this.notifications, ...response.data.notifications];
          this.hasMoreNotifications = this.notifications.length < this.totalCount;
        }
        this.isLoadingMore = false;
      },
      error: (error) => {
        console.error('Error loading more notifications:', error);
        this.isLoadingMore = false;
      }
    });
    this.subscriptions.push(sub);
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
    this.loadNotifications();
  }

  markAllAsRead(): void {
    const sub = this.notificationService.markAllAsRead().subscribe({
      next: () => {
        this.unreadCount = 0;
        // Update all notifications to read status
        this.notifications = this.notifications.map(n => ({
          ...n,
          is_read: true,
          read_at: new Date()
        }));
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
        this.totalCount--;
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
        this.updateUnreadCount();
        this.totalCount--;
        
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
        console.log(message);
      },
      error: (error) => {
        console.error(`Error ${action}ing invitation:`, error);
        this.isProcessing[notificationId] = false;
      }
    });
    this.subscriptions.push(sub);
  }

  getNotificationIcon(type: string): string {
    return this.notificationService.getNotificationIcon(type);
  }

  formatNotificationType(type: string): string {
    // Replace all underscores with spaces and capitalize each word
    return type
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  }

  getCommentAuthorName(notification: Notification): string {
    if (!notification.metadata?.comment_author_data) {
      return '';
    }
    
    const author = notification.metadata.comment_author_data;
    const fullName = `${author.first_name || ''} ${author.last_name || ''}`.trim();
    
    if (fullName) {
      return fullName;
    } else if (author.username) {
      return author.username;
    } else if (author.email) {
      return author.email;
    }
    
    return 'Unknown User';
  }

  getOrganizationName(notification: Notification): string {
    if (!notification.metadata) {
      return '';
    }
    
    // Try to get from organization_data first
    if (notification.metadata.organization_data?.name) {
      return notification.metadata.organization_data.name;
    }
    
    // Fallback to organization_name in metadata
    if (notification.metadata.organization_name) {
      return notification.metadata.organization_name;
    }
    
    return '';
  }


  formatTime(date: Date | string): string {
    if (!date) return 'Unknown';
    
    const notificationDate = new Date(date);
    
    // Check if the date is valid
    if (isNaN(notificationDate.getTime())) {
      return 'Invalid date';
    }
    
    const now = new Date();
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

  handleNotificationClick(notification: Notification, event: Event): void {
    // Prevent navigation if clicking on action buttons
    const target = event.target as HTMLElement;
    if (target.closest('button') || target.closest('.notification-actions')) {
      return;
    }

    // Only navigate if action_url exists
    if (notification.action_url) {
      // Mark as read if it's unread
      if (!notification.is_read) {
        this.markAsRead(notification);
      }
      
      // Navigate to the action URL
      this.router.navigate([notification.action_url]);
    }
  }

  private markAsRead(notification: Notification): void {
    // Optimistically update the local state
    notification.is_read = true;
    notification.read_at = new Date();
    this.updateUnreadCount();
    
    // Call the service to update on the server
    const sub = this.notificationService.markAsRead(notification._id).subscribe({
      error: (error) => {
        // Revert if error
        notification.is_read = false;
        delete notification.read_at;
        this.updateUnreadCount();
        console.error('Error marking notification as read:', error);
      }
    });
    this.subscriptions.push(sub);
  }

  private updateUnreadCount(): void {
    this.unreadCount = this.notifications.filter(n => !n.is_read).length;
  }
}
