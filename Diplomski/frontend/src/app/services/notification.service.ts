import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, BehaviorSubject, interval, Subscription } from 'rxjs';
import { tap, map, switchMap, startWith } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { Notification, NotificationResponse, NotificationAction } from '../models/notification.model';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private apiUrl = `${environment.apiUrl}/api/notifications`;
  private notificationsSubject = new BehaviorSubject<Notification[]>([]);
  private unreadCountSubject = new BehaviorSubject<number>(0);
  private pollingSubscription: Subscription | null = null;
  private isPolling = false;
  private lastNotificationCheck: Date | null = null;

  public notifications$ = this.notificationsSubject.asObservable();
  public unreadCount$ = this.unreadCountSubject.asObservable();

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  // Note: Authentication is now handled via HTTP-only cookies
  // No need for manual header management

  // Get user notifications
  getNotifications(options: {
    limit?: number;
    offset?: number;
    unread_only?: boolean;
    type?: string;
  } = {}): Observable<NotificationResponse> {
    // Check if user is authenticated before making API calls
    if (!this.authService.isAuthenticated()) {
      return new Observable(observer => {
        observer.next({
          success: true,
          data: {
            notifications: [],
            pagination: {
              current: 1,
              pages: 1,
              total: 0
            },
            unread_count: 0
          }
        });
        observer.complete();
      });
    }

    let params = new HttpParams();
    
    if (options.limit) params = params.set('limit', options.limit.toString());
    if (options.offset) params = params.set('offset', options.offset.toString());
    if (options.unread_only) params = params.set('unread_only', 'true');
    if (options.type) params = params.set('type', options.type);

    return this.http.get<NotificationResponse>(this.apiUrl, { 
      params,
      withCredentials: true
    }).pipe(
      tap(response => {
        if (response.success) {
          this.notificationsSubject.next(response.data.notifications);
          if (response.data.unread_count !== undefined) {
            this.unreadCountSubject.next(response.data.unread_count);
          }
        }
      })
    );
  }

  // Get unread count
  getUnreadCount(): Observable<number> {
    return this.http.get<{success: boolean, data: {count: number}}>(`${this.apiUrl}/unread-count`, {
      withCredentials: true
    }).pipe(
      map(response => response.data.count),
      tap(count => this.unreadCountSubject.next(count))
    );
  }

  // Mark notification as read
  markAsRead(notificationId: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/${notificationId}/read`, {}, {
      withCredentials: true
    }).pipe(
      tap(() => {
        const notifications = this.notificationsSubject.value;
        const notification = notifications.find(n => n._id === notificationId);
        if (notification && !notification.is_read) {
          notification.is_read = true;
          notification.read_at = new Date();
          this.notificationsSubject.next([...notifications]);
          this.updateUnreadCount();
        }
      })
    );
  }

  // Mark notification as unread
  markAsUnread(notificationId: string): Observable<any> {
    return this.http.put(`${this.apiUrl}/${notificationId}/unread`, {}, {
      withCredentials: true
    }).pipe(
      tap(() => {
        const notifications = this.notificationsSubject.value;
        const notification = notifications.find(n => n._id === notificationId);
        if (notification && notification.is_read) {
          notification.is_read = false;
          notification.read_at = undefined;
          this.notificationsSubject.next([...notifications]);
          this.updateUnreadCount();
        }
      })
    );
  }

  // Mark all notifications as read
  markAllAsRead(): Observable<any> {
    return this.http.put(`${this.apiUrl}/mark-all-read`, {}, {
      withCredentials: true
    }).pipe(
      tap(() => {
        // Update all notifications to read status immediately
        const notifications = this.notificationsSubject.value.map(n => ({
          ...n,
          is_read: true,
          read_at: new Date()
        }));
        this.notificationsSubject.next(notifications);
        this.unreadCountSubject.next(0);
      })
    );
  }

  // Handle notification action (for organization invitations)
  handleNotificationAction(action: NotificationAction): Observable<any> {
    return this.http.post(`${this.apiUrl}/${action.notificationId}/action`, {
      action: action.action
    }, {
      withCredentials: true
    }).pipe(
      tap(() => {
        // Refresh notifications to get updated status
        this.refreshNotifications(5);
      })
    );
  }

  // Delete notification
  deleteNotification(notificationId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${notificationId}`, {
      withCredentials: true
    }).pipe(
      tap(() => {
        const notifications = this.notificationsSubject.value.filter(
          n => n._id !== notificationId
        );
        this.notificationsSubject.next(notifications);
        this.updateUnreadCount();
      })
    );
  }

  // Refresh notifications
  refreshNotifications(limit: number = 20): void {
    this.getNotifications({ limit }).subscribe();
  }

  // Update unread count
  private updateUnreadCount(): void {
    const unreadCount = this.notificationsSubject.value.filter(n => !n.is_read).length;
    this.unreadCountSubject.next(unreadCount);
  }

  // Get notification icon based on type
  getNotificationIcon(type: string): string {
    const iconMap: { [key: string]: string } = {
      'task_assigned': 'fa-tasks',
      'task_completed': 'fa-check-circle',
      'task_overdue': 'fa-exclamation-triangle',
      'task_due_soon': 'fa-clock',
      'comment_mention': 'fa-at',
      'comment_added': 'fa-comment',
      'project_invite': 'fa-user-plus',
      'project_created': 'fa-plus-circle',
      'project_completed': 'fa-check-double',
      'status_change': 'fa-exchange-alt',
      'priority_change': 'fa-flag',
      'due_date_change': 'fa-calendar',
      'time_logged': 'fa-stopwatch',
      'file_uploaded': 'fa-file-upload',
      'member_added': 'fa-user-plus',
      'member_removed': 'fa-user-minus',
      'role_changed': 'fa-user-cog',
      'system_announcement': 'fa-bullhorn',
      'maintenance_notice': 'fa-tools',
      'organization_invitation': 'fa-building',
      'invitation_accepted': 'fa-check-circle',
      'invitation_declined': 'fa-times-circle'
    };
    return iconMap[type] || 'fa-bell';
  }

  // Start polling for new notifications
  startPolling(intervalMs: number = 10000): void {
    if (this.isPolling) return;
    
    // Don't start polling if user is not authenticated
    if (!this.authService.isAuthenticated()) {
      return;
    }
    
    this.isPolling = true;
    this.pollingSubscription = interval(intervalMs)
      .pipe(
        startWith(0), // Start immediately
        switchMap(() => this.getNotifications({ limit: 5 }))
      )
      .subscribe({
        next: (response) => {
          if (response.success) {
            const newNotifications = response.data.notifications;
            const currentNotifications = this.notificationsSubject.value;
            
            // Check if there are new notifications
            if (this.hasNewNotifications(currentNotifications, newNotifications)) {
              this.notificationsSubject.next(newNotifications);
              this.updateUnreadCount();
            }
          }
        },
        error: (error) => {
          console.error('Error polling notifications:', error);
        }
      });
  }

  // Stop polling for notifications
  stopPolling(): void {
    if (this.pollingSubscription) {
      this.pollingSubscription.unsubscribe();
      this.pollingSubscription = null;
    }
    this.isPolling = false;
  }

  // Check if there are new notifications
  private hasNewNotifications(current: Notification[], newNotifications: Notification[]): boolean {
    if (current.length === 0) return true;
    if (newNotifications.length === 0) return false;
    
    // Check if the first notification (most recent) is different
    const currentFirst = current[0];
    const newFirst = newNotifications[0];
    
    return !currentFirst || currentFirst._id !== newFirst._id || 
           currentFirst.updated_at !== newFirst.updated_at;
  }

  // Check if polling is active
  isPollingActive(): boolean {
    return this.isPolling;
  }

}
