export interface SlackMessage {
  _id: string;
  organization_id: string;
  task_id: string;
  channel: string;
  timestamp: string;
  message_type: SlackMessageType;
  slack_team_id: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type SlackMessageType = 
  | 'task_created' | 'task_updated' | 'task_assigned' 
  | 'task_completed' | 'task_deleted' | 'comment_added';

export interface SlackMessageListResponse {
  success: boolean;
  data: {
    messages: SlackMessage[];
    pagination: {
      current: number;
      pages: number;
      total: number;
    };
  };
}
