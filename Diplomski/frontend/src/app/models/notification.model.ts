export interface Notification {
  _id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  related_entity?: {
    type: 'task' | 'project' | 'comment' | 'user' | 'organization';
    id: string;
  };
  action_url?: string;
  is_read: boolean;
  read_at?: Date;
  metadata?: {
    comment_author?: string;
    comment_author_data?: {
      _id: string;
      first_name?: string;
      last_name?: string;
      username?: string;
      email?: string;
    };
    organization_id?: string;
    organization_data?: {
      _id: string;
      name: string;
    };
    organization_name?: string;
    [key: string]: any;
  };
  created_at: Date;
  updated_at: Date;
}

export type NotificationType = 
  | 'task_assigned' 
  | 'task_completed' 
  | 'task_overdue' 
  | 'task_due_soon'
  | 'comment_mention' 
  | 'comment_added' 
  | 'priority_change' 
  | 'due_date_change'
  | 'member_added' 
  | 'member_removed'
  | 'role_changed' 
  | 'organization_invitation'
  | 'invitation_accepted'
  | 'invitation_declined';

export interface NotificationResponse {
  success: boolean;
  data: {
    notifications: Notification[];
    pagination?: {
      current: number;
      pages: number;
      total: number;
    };
    unread_count?: number;
  };
  message?: string;
}

export interface NotificationAction {
  notificationId: string;
  action: 'accept' | 'decline' | 'mark_read' | 'mark_unread';
}
