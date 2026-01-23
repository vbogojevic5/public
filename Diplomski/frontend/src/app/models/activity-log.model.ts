export interface ActivityLog {
  _id: string;
  organization_id: string;
  user_id: string;
  action: ActivityAction;
  entity_type: EntityType;
  entity_id?: string;
  entity_name?: string;
  changes?: any;
  metadata?: any;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
}

export type ActivityAction = 
  | 'created' | 'updated' | 'deleted' | 'assigned' | 'unassigned'
  | 'commented' | 'completed' | 'archived' | 'restored' | 'status_changed'
  | 'priority_changed' | 'due_date_changed' | 'time_logged' | 'file_uploaded'
  | 'member_added' | 'member_removed' | 'role_changed' | 'login' | 'logout'
  | 'viewed' | 'organization_updated';

export type EntityType = 
  | 'task' | 'project' | 'user' | 'organization' | 'comment' 
  | 'attachment' | 'time_entry' | 'team';

export interface ActivityLogListResponse {
  success: boolean;
  data: {
    activities: ActivityLog[];
    pagination: {
      current: number;
      pages: number;
      total: number;
    };
  };
}
