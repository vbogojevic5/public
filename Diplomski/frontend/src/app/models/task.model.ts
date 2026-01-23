import { User } from './user.model';

export interface Task {
  _id: string;
  title: string;
  description?: string;
  task_number: number;
  display_number: string;
  project_id?: string | { _id: string; name: string; project_number?: number };
  organization_id: string;
  created_by: User;
  assigned_to: User[];
  type: string; // Changed from specific union type to string to support dynamic task types
  status: 'todo' | 'in-progress' | 'review' | 'done' | 'blocked';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  category?: string;
  due_date?: string;
  start_date?: string;
  completed_at?: string;
  estimated_hours?: number;
  remaining_hours?: number;
  time_entries: TimeEntry[];
  parent_task?: string;
  comments: Comment[];
  status_history: StatusHistory[];
  position: number;
  assignee_progress: AssigneeProgress[];
  created_at: string;
  updated_at: string;
}

export interface AssigneeProgress {
  user_id: string;
  status: 'pending' | 'in_progress' | 'completed';
  completed_at?: string;
}

export interface TimeEntry {
  _id: string;
  user_id: User;
  hours: number;
  description?: string;
  date: string;
  created_at: string;
}

export interface Attachment {
  _id: string;
  file_name: string;
  file_url: string;
  file_size?: number;
  mime_type?: string;
  uploaded_by: User;
  uploaded_at: string;
}

export interface Comment {
  _id: string;
  user_id: User;
  text: string;
  is_edited: boolean;
  created_at: string;
  updated_at?: string;
}

export interface StatusHistory {
  _id: string;
  status: string;
  changed_by: User;
  comment?: string;
  changed_at: string;
}

export interface TaskCreateRequest {
  title: string;
  description?: string;
  project_id?: string | { _id: string; name: string; project_number?: number };
  assigned_to?: string[];
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  type?: string; // Changed from specific union type to string to support dynamic task types
  start_date?: string;
  due_date?: string;
  estimated_hours?: number;
  category?: string;
}

export interface TaskUpdateRequest {
  title?: string;
  description?: string;
  status?: 'backlog' | 'todo' | 'in-progress' | 'review' | 'done' | 'blocked';
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  assigned_to?: string[];
  due_date?: string;
  estimated_hours?: number;
  remaining_hours?: number;
  category?: string;
}

export interface TaskListResponse {
  success: boolean;
  data: {
    tasks: Task[];
    pagination: {
      current: number;
      pages: number;
      total: number;
    };
  };
}

export interface TaskResponse {
  success: boolean;
  message?: string;
  data: {
    task: Task;
  };
}

export interface CommentRequest {
  text: string;
}

export interface TimeEntryRequest {
  hours: number;
  description?: string;
}

export interface StatusUpdateRequest {
  status: 'todo' | 'in-progress' | 'review' | 'done' | 'blocked';
  position?: number;
}
