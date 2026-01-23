import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { 
  Task, 
  TaskCreateRequest, 
  TaskUpdateRequest, 
  TaskListResponse, 
  TaskResponse,
  CommentRequest,
  TimeEntryRequest,
  StatusUpdateRequest
} from '../models/task.model';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class TaskService {
  private apiUrl = `${environment.apiUrl}/api/tasks`;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) { }

  // Note: Authentication is now handled via HTTP-only cookies
  // No need for manual header management

  // Get all tasks
  getTasks(params?: {
    project_id?: string;
    page?: number;
    limit?: number;
    status?: string;
    priority?: string;
    assigned_to?: string;
    search?: string;
    sortBy?: string;
    sortOrder?: string;
  }): Observable<TaskListResponse> {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          queryParams.append(key, value.toString());
        }
      });
    }
    
    return this.http.get<TaskListResponse>(
      `${this.apiUrl}?${queryParams.toString()}`,
      { }
    );
  }

  // Get single task
  getTask(id: string): Observable<TaskResponse> {
    return this.http.get<TaskResponse>(
      `${this.apiUrl}/${id}`,
      { }
    );
  }

  // Create new task
  createTask(taskData: TaskCreateRequest): Observable<TaskResponse> {
    return this.http.post<TaskResponse>(
      this.apiUrl,
      taskData,
      { }
    );
  }

  // Update task
  updateTask(id: string, taskData: TaskUpdateRequest): Observable<TaskResponse> {
    return this.http.put<TaskResponse>(
      `${this.apiUrl}/${id}`,
      taskData,
      { }
    );
  }

  // Delete task
  deleteTask(id: string): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(
      `${this.apiUrl}/${id}`,
      { }
    );
  }

  // Add comment to task
  addComment(taskId: string, comment: CommentRequest): Observable<{ success: boolean; message: string; data: { comment: any } }> {
    return this.http.post<{ success: boolean; message: string; data: { comment: any } }>(
      `${this.apiUrl}/${taskId}/comments`,
      comment,
      { }
    );
  }

  // Update comment
  updateComment(commentId: string, comment: CommentRequest): Observable<{ success: boolean; message: string; data: { comment: any } }> {
    return this.http.put<{ success: boolean; message: string; data: { comment: any } }>(
      `${this.apiUrl}/comments/${commentId}`,
      comment,
      { }
    );
  }

  // Delete comment
  deleteComment(commentId: string): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(
      `${this.apiUrl}/comments/${commentId}`,
      { }
    );
  }

  // Add assignee to task
  addAssignee(taskId: string, userId: string): Observable<{ success: boolean; message: string }> {
    return this.http.post<{ success: boolean; message: string }>(
      `${this.apiUrl}/${taskId}/assignees`,
      { user_id: userId },
      { }
    );
  }

  // Remove assignee from task
  removeAssignee(taskId: string, userId: string): Observable<{ success: boolean; message: string }> {
    return this.http.delete<{ success: boolean; message: string }>(
      `${this.apiUrl}/${taskId}/assignees/${userId}`,
      { }
    );
  }

  // Add time entry to task
  addTimeEntry(taskId: string, timeEntry: TimeEntryRequest): Observable<{ success: boolean; message: string }> {
    return this.http.post<{ success: boolean; message: string }>(
      `${this.apiUrl}/${taskId}/time-entries`,
      timeEntry,
      { }
    );
  }

  // Update task status (for Kanban)
  updateTaskStatus(taskId: string, statusUpdate: StatusUpdateRequest): Observable<{ success: boolean; message: string }> {
    return this.http.patch<{ success: boolean; message: string }>(
      `${this.apiUrl}/${taskId}/status`,
      statusUpdate,
      { }
    );
  }
}
