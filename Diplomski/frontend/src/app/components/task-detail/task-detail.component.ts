import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { TaskService } from '../../services/task.service';
import { ProjectService } from '../../services/project.service';
import { TeamService, OrganizationMember } from '../../services/team.service';
import { AuthService, User } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';
import { Task, Comment } from '../../models/task.model';
import { Project } from '../../models/project.model';

@Component({
  selector: 'app-task-detail',
  templateUrl: './task-detail.component.html',
  styleUrls: ['./task-detail.component.css'],
  encapsulation: ViewEncapsulation.None
})
export class TaskDetailComponent implements OnInit {
  task: Task | null = null;
  projects: Project[] = [];
  organizationMembers: OrganizationMember[] = [];
  filteredUsers: OrganizationMember[] = [];
  currentUser: User | null = null;
  
  loading = true;
  error: string | null = null;
  
  // Comment functionality
  newComment = '';
  addingComment = false;
  
  // Mention functionality
  showMentionDropdown = false;
  mentionSearchTerm = '';
  mentionStartPos = 0;
  filteredMentionUsers: OrganizationMember[] = [];
  
  // Assignee functionality
  showAssigneeDropdown = false;
  assigneeSearchTerm = '';
  
  // Dropdown functionality
  showStatusDropdown = false;
  showPriorityDropdown = false;
  
  // Edit description modal
  showEditDescriptionModal = false;
  editingDescription = '';
  savingDescription = false;
  
  // Edit task details modal
  showEditTaskDetailsModal = false;
  editingTaskDetails = {
    description: '',
    status: 'todo' as 'todo' | 'in-progress' | 'review' | 'done' | 'blocked',
    priority: 'low' as 'low' | 'medium' | 'high' | 'urgent',
    due_date: ''
  };
  savingTaskDetails = false;
  
  // Edit comment
  editingComment: Comment | null = null;
  editingCommentText = '';
  
  // Comment dropdown
  showCommentDropdown: { [key: string]: boolean } = {};
  
  // Take task functionality
  takingTask = false;
  
  // Abandon task functionality
  abandoningTask = false;

  // Custom messages
  customMessageSuccess: string | null = null;
  customMessageError: string | null = null;

  // Custom confirmation dialog
  showConfirmDialog = false;
  confirmMessage = '';
  confirmCallback: (() => void) | null = null;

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

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private taskService: TaskService,
    private projectService: ProjectService,
    private teamService: TeamService,
    private authService: AuthService,
    private notificationService: NotificationService,
    private sanitizer: DomSanitizer
  ) {
    this.currentUser = this.authService.getCurrentUser();
  }

  ngOnInit(): void {
    this.loadTask();
    this.loadProjects();
    this.loadOrganizationMembers();
    
    // Add global click listener to close dropdowns when clicking outside
    document.addEventListener('click', (event) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.custom-dropdown') && !target.closest('.assign-dropdown') && !target.closest('.comment-dropdown')) {
        this.showStatusDropdown = false;
        this.showPriorityDropdown = false;
        this.showAssigneeDropdown = false;
        this.closeAllCommentDropdowns();
      }
    });
  }

  loadTask(): void {
    const taskId = this.route.snapshot.paramMap.get('id');
    if (!taskId) {
      this.error = 'Task ID not provided';
      this.loading = false;
      return;
    }

    this.taskService.getTask(taskId).subscribe({
      next: (response) => {
        if (response.success) {
          this.task = response.data.task;
          this.editingDescription = this.task?.description || '';
        } else {
          this.error = response.message || 'Failed to load task';
        }
        this.loading = false;
      },
      error: (error) => {
        this.error = 'Failed to load task';
        this.loading = false;
        console.error('Error loading task:', error);
      }
    });
  }

  loadProjects(): void {
    this.projectService.getProjects({ limit: 100 }).subscribe({
      next: (response) => {
        if (response.success) {
          this.projects = response.data.projects;
        }
      },
      error: (error) => {
        console.error('Error loading projects:', error);
      }
    });
  }

  loadOrganizationMembers(): void {
    this.teamService.getOrganizationMembers().subscribe({
      next: (response) => {
        if (response.success) {
          this.organizationMembers = response.data.members;
          this.filteredUsers = [...this.organizationMembers];
        }
      },
      error: (error) => {
        console.error('Error loading organization members:', error);
      }
    });
  }

  // Navigation
  onCommentClick(event: Event): void {
    const target = event.target as HTMLElement;
    if (target.classList.contains('user-mention')) {
      const userId = target.getAttribute('data-user-id');
      if (userId) {
        this.navigateToProfile(userId);
      }
    }
  }

  onDescriptionClick(event: Event): void {
    const target = event.target as HTMLElement;
    if (target.classList.contains('user-mention')) {
      const userId = target.getAttribute('data-user-id');
      if (userId) {
        this.navigateToProfile(userId);
      }
    }
  }

  // Navigation methods
  navigateToProfile(userId: string): void {
    this.router.navigate(['/profile', userId]);
  }

  goBack(): void {
    window.history.back();
  }

  // Task permissions
  canEditTask(): boolean {
    if (!this.task || !this.currentUser) return false;
    return this.task.assigned_to.some(assignee => assignee._id === this.currentUser?._id) || 
           this.task.created_by._id === this.currentUser._id;
  }

  canChangeStatus(): boolean {
    if (!this.task || !this.currentUser) return false;
    return this.task.assigned_to.some(assignee => assignee._id === this.currentUser?._id) || 
           this.task.created_by._id === this.currentUser._id;
  }

  canEditComment(comment: Comment): boolean {
    if (!this.currentUser) return false;
    return comment.user_id._id === this.currentUser._id;
  }

  hasAssignees(): boolean {
    if (!this.task) return false;
    return this.task.assigned_to && this.task.assigned_to.length > 0;
  }

  isUserAssignedToTask(): boolean {
    if (!this.task || !this.currentUser) return false;
    return this.task.assigned_to.some(assignee => assignee._id === this.currentUser!._id);
  }

  // Task updates
  updateTaskStatus(): void {
    if (!this.task) return;
    
    this.taskService.updateTaskStatus(this.task._id, { status: this.task.status }).subscribe({
      next: (response) => {
        if (!response.success) {
          console.error('Failed to update task status');
        }
      },
      error: (error) => {
        console.error('Error updating task status:', error);
      }
    });
  }

  updateTaskPriority(): void {
    if (!this.task) return;
    
    this.taskService.updateTask(this.task._id, { priority: this.task.priority }).subscribe({
      next: (response) => {
        if (!response.success) {
          console.error('Failed to update task priority');
        }
      },
      error: (error) => {
        console.error('Error updating task priority:', error);
      }
    });
  }

  updateTaskDueDate(): void {
    if (!this.task) return;
    
    this.taskService.updateTask(this.task._id, { due_date: this.task.due_date }).subscribe({
      next: (response) => {
        if (!response.success) {
          console.error('Failed to update task due date');
        }
      },
      error: (error) => {
        console.error('Error updating task due date:', error);
      }
    });
  }

  takeTask(): void {
    if (!this.task || !this.currentUser || this.takingTask) return;
    
    this.takingTask = true;
    
    // Add current user to assigned_to array
    const currentAssignedIds = this.task.assigned_to.map(assignee => assignee._id);
    const updatedAssignedIds = [...currentAssignedIds, this.currentUser._id];
    
    this.taskService.updateTask(this.task._id, { assigned_to: updatedAssignedIds }).subscribe({
      next: (response) => {
        if (response.success) {
          // Convert organizations to match task model's OrganizationMembership interface
          const convertedOrganizations = this.currentUser!.organizations.map((org: any) => ({
            organization_id: typeof org.organization_id === 'string' ? org.organization_id : org.organization_id._id,
            role: org.role,
            is_team_manager: org.is_team_manager || false,
            joined_at: org.joined_at || new Date().toISOString()
          }));
          
          // Add current user to the task's assigned_to array with proper typing
          const userToAdd: User = {
            _id: this.currentUser!._id,
            first_name: this.currentUser!.first_name,
            last_name: this.currentUser!.last_name,
            username: this.currentUser!.username,
            email: this.currentUser!.email,
            type: this.currentUser!.type,
            organizations: convertedOrganizations,
            settings: {
              active_organization_id: this.currentUser!.settings.active_organization_id,
              theme: this.currentUser!.settings.theme,
              notifications: this.currentUser!.settings.notifications,
              last_accessed_organizations: (this.currentUser!.settings.last_accessed_organizations || []).map((org: any) => ({
                organization_id: org.organization_id,
                last_accessed_at: org.last_accessed_at
              }))
            },
            date_of_birth: this.currentUser!.date_of_birth,
            start_date: this.currentUser!.start_date,
            avatar_url: this.currentUser!.avatar_url,
            is_active: this.currentUser!.is_active,
            last_login: this.currentUser!.last_login,
            created_at: this.currentUser!.created_at,
            updated_at: this.currentUser!.updated_at
          };
          this.task!.assigned_to.push(userToAdd);
          
          // Refresh the task data to ensure we have the latest state
          this.loadTask();
        } else {
          console.error('Failed to take task:', response.message || 'Unknown error');
        }
        this.takingTask = false;
      },
      error: (error) => {
        console.error('Error taking task:', error);
        this.takingTask = false;
      }
    });
  }

  abandonTask(): void {
    if (!this.task || !this.currentUser || this.abandoningTask) return;
    
    // Show confirmation dialog
    this.showConfirmation(
      `Are you sure you want to abandon this task?\n\n` +
      `Task: "${this.task.title}"\n\n`,
      () => this.performAbandonTask()
    );
  }

  performAbandonTask(): void {
    if (!this.task || !this.currentUser || this.abandoningTask) return;
    
    this.abandoningTask = true;
    
    // Remove current user from assigned_to array
    const currentAssignedIds = this.task.assigned_to.map(assignee => assignee._id);
    const updatedAssignedIds = currentAssignedIds.filter(id => id !== this.currentUser!._id);
    
    this.taskService.updateTask(this.task._id, { assigned_to: updatedAssignedIds }).subscribe({
      next: (response) => {
        if (response.success) {
          // Remove current user from the task's assigned_to array
          this.task!.assigned_to = this.task!.assigned_to.filter(assignee => assignee._id !== this.currentUser!._id);
          
          // Refresh the task data to ensure we have the latest state
          this.loadTask();
          
          // Show success message
          this.showMessage('Task abandoned successfully');
          console.log('Successfully abandoned task');
        } else {
          console.error('Failed to abandon task:', response.message || 'Unknown error');
          this.showMessage('Failed to abandon task. Please try again.', true);
        }
        this.abandoningTask = false;
      },
      error: (error) => {
        console.error('Error abandoning task:', error);
        this.showMessage('Error abandoning task. Please try again.', true);
        this.abandoningTask = false;
      }
    });
  }

  // Description editing
  editDescription(): void {
    this.editingDescription = this.task?.description || '';
    this.showEditDescriptionModal = true;
  }

  closeEditDescriptionModal(): void {
    this.showEditDescriptionModal = false;
    this.editingDescription = '';
  }

  // Task details editing
  editTaskDetails(): void {
    if (this.task) {
      this.editingTaskDetails = {
        description: this.task.description || '',
        status: this.task.status as 'todo' | 'in-progress' | 'review' | 'done' | 'blocked',
        priority: this.task.priority as 'low' | 'medium' | 'high' | 'urgent',
        due_date: this.task.due_date ? this.formatDateForInput(this.task.due_date) : ''
      };
      this.showEditTaskDetailsModal = true;
    }
  }

  closeEditTaskDetailsModal(): void {
    this.showEditTaskDetailsModal = false;
    this.editingTaskDetails = {
      description: '',
      status: 'todo' as 'todo' | 'in-progress' | 'review' | 'done' | 'blocked',
      priority: 'low' as 'low' | 'medium' | 'high' | 'urgent',
      due_date: ''
    };
  }

  formatDateForInput(date: string | Date): string {
    const d = new Date(date);
    return d.toISOString().split('T')[0];
  }

  getPriorityClass(priority: string): string {
    return `priority-${priority}`;
  }

  getTypeClass(type: string): string {
    return `type-${type}`;
  }

  capitalizeFirstLetter(text: string): string {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  saveDescription(): void {
    if (!this.task) return;
    
    this.savingDescription = true;
    this.taskService.updateTask(this.task._id, { description: this.editingDescription }).subscribe({
      next: (response) => {
        if (response.success) {
          this.task!.description = this.editingDescription;
          this.closeEditDescriptionModal();
        } else {
          console.error('Failed to update task description');
        }
        this.savingDescription = false;
      },
      error: (error) => {
        console.error('Error updating task description:', error);
        this.savingDescription = false;
      }
    });
  }

  saveTaskDetails(): void {
    if (!this.task) return;
    
    this.savingTaskDetails = true;
    const updateData: any = {
      description: this.editingTaskDetails.description,
      status: this.editingTaskDetails.status,
      priority: this.editingTaskDetails.priority
    };
    
    if (this.editingTaskDetails.due_date) {
      updateData.due_date = this.editingTaskDetails.due_date;
    }
    
    this.taskService.updateTask(this.task._id, updateData).subscribe({
      next: (response) => {
        if (response.success) {
          // Update the task object with new values
          this.task!.description = this.editingTaskDetails.description;
          this.task!.status = this.editingTaskDetails.status as 'todo' | 'in-progress' | 'review' | 'done' | 'blocked';
          this.task!.priority = this.editingTaskDetails.priority as 'low' | 'medium' | 'high' | 'urgent';
          if (this.editingTaskDetails.due_date) {
            this.task!.due_date = this.editingTaskDetails.due_date;
          }
          this.closeEditTaskDetailsModal();
        } else {
          console.error('Failed to update task details');
        }
        this.savingTaskDetails = false;
      },
      error: (error) => {
        console.error('Error updating task details:', error);
        this.savingTaskDetails = false;
      }
    });
  }

  // Comments
  addComment(): void {
    if (!this.task || !this.newComment.trim()) return;
    
    this.addingComment = true;
    // Save plain text to database, process mentions only for display
    const commentText = this.newComment;
    
    this.taskService.addComment(this.task._id, { text: commentText }).subscribe({
      next: (response) => {
        if (response.success && response.data && response.data.comment) {
          this.task!.comments.unshift(response.data.comment);
          this.newComment = '';
          // Notifications are now handled in the backend
        } else {
          console.error('Failed to add comment:', response.message || 'Unknown error');
        }
        this.addingComment = false;
      },
      error: (error) => {
        console.error('Error adding comment:', error);
        this.addingComment = false;
      }
    });
  }

  editComment(comment: Comment): void {
    this.editingComment = comment;
    // Check if comment text contains HTML and strip it if needed
    this.editingCommentText = this.stripHtmlFromText(comment.text);
  }

  cancelCommentEdit(): void {
    this.editingComment = null;
    this.editingCommentText = '';
  }

  saveCommentEdit(): void {
    if (!this.editingComment || !this.editingCommentText.trim()) return;

    // Save plain text to database, process mentions only for display
    const commentText = this.editingCommentText;

    this.taskService.updateComment(this.editingComment._id, { text: commentText }).subscribe({
      next: (response) => {
        if (response.success && response.data && response.data.comment && this.editingComment) {
          // Update the comment in the array with the response data
          const commentIndex = this.task!.comments.findIndex(c => c._id === this.editingComment!._id);
          if (commentIndex !== -1) {
            this.task!.comments[commentIndex] = response.data.comment;
          }
          this.editingComment = null;
          this.editingCommentText = '';
        } else {
          console.error('Failed to update comment:', response.message || 'Unknown error');
        }
      },
      error: (error) => {
        console.error('Error updating comment:', error);
        // Even if there's an error, try to refresh the task to get the latest state
        this.loadTask();
      }
    });
  }

  deleteComment(comment: Comment): void {
    this.showConfirmation('Are you sure you want to delete this comment?', () => this.performDeleteComment(comment));
  }

  performDeleteComment(comment: Comment): void {
    
    this.taskService.deleteComment(comment._id).subscribe({
      next: (response) => {
        if (response.success) {
          this.task!.comments = this.task!.comments.filter(c => c._id !== comment._id);
        } else {
          console.error('Failed to delete comment:', response.message || 'Unknown error');
        }
      },
      error: (error) => {
        console.error('Error deleting comment:', error);
        // Even if there's an error, try to refresh the task to get the latest state
        this.loadTask();
      }
    });
  }

  // Assignees
  addAssignee(user: OrganizationMember): void {
    if (!this.task || this.isUserAssigned(user._id)) return;
    
    // Reload task data to get latest version before updating
    this.taskService.getTask(this.task._id).subscribe({
      next: (taskResponse) => {
        if (taskResponse.success) {
          const latestTask = taskResponse.data.task;
          
          // Add user ID to assigned_to array
          const currentAssignedIds = latestTask.assigned_to.map(assignee => assignee._id);
          const updatedAssignedIds = [...currentAssignedIds, user._id];
          
          this.taskService.updateTask(latestTask._id, { assigned_to: updatedAssignedIds }).subscribe({
            next: (response) => {
              if (response.success) {
                // Convert OrganizationMember to User format
                const userToAdd = {
                  _id: user._id,
                  first_name: user.first_name,
                  last_name: user.last_name,
                  username: user.username,
                  email: user.email,
                  type: 'user' as const,
                  organizations: [],
                  settings: {
                    theme: 'light' as const,
                    notifications: {
                      email: true,
                      push: true,
                      task_assignments: true,
                      project_updates: true,
                      mentions: true
                    },
                    last_accessed_organizations: []
                  },
                  date_of_birth: '',
                  start_date: '',
                  phone_number: '',
                  department: user.department,
                  position: user.position,
                  is_active: true,
                  last_login: '',
                  created_at: '',
                  updated_at: ''
                };
                this.task!.assigned_to.push(userToAdd);
                // Don't close dropdown to allow multiple selections
                // this.showAssigneeDropdown = false;
                // this.assigneeSearchTerm = '';
              } else {
                console.error('Failed to add assignee');
              }
            },
            error: (error) => {
              console.error('Error adding assignee:', error);
            }
          });
        } else {
          console.error('Failed to reload task data');
        }
      },
      error: (error) => {
        console.error('Error reloading task:', error);
      }
    });
  }

  removeAssignee(assignee: any): void {
    if (!this.task) return;
    
    // Reload task data to get latest version before updating
    this.taskService.getTask(this.task._id).subscribe({
      next: (taskResponse) => {
        if (taskResponse.success) {
          const latestTask = taskResponse.data.task;
          
          // Remove user ID from assigned_to array
          const currentAssignedIds = latestTask.assigned_to.map(a => a._id);
          const updatedAssignedIds = currentAssignedIds.filter(id => id !== assignee._id);
          
          this.taskService.updateTask(latestTask._id, { assigned_to: updatedAssignedIds }).subscribe({
            next: (response) => {
              if (response.success) {
                this.task!.assigned_to = this.task!.assigned_to.filter(a => a._id !== assignee._id);
              } else {
                console.error('Failed to remove assignee');
              }
            },
            error: (error) => {
              console.error('Error removing assignee:', error);
            }
          });
        } else {
          console.error('Failed to reload task data');
        }
      },
      error: (error) => {
        console.error('Error reloading task:', error);
      }
    });
  }

  isUserAssigned(userId: string): boolean {
    if (!this.task) return false;
    return this.task.assigned_to.some(assignee => assignee._id === userId);
  }


  onAssigneeSearchBlur(): void {
    // Only close if not clicking on dropdown content
    setTimeout(() => {
      if (!document.querySelector('.assign-dropdown-content:hover')) {
        this.showAssigneeDropdown = false;
      }
    }, 100);
  }

  filterAssigneeOptions(): void {
    const searchTerm = this.assigneeSearchTerm.toLowerCase();
    this.filteredUsers = this.organizationMembers.filter(user => 
      this.getUserDisplayName(user).toLowerCase().includes(searchTerm)
    );
  }

  // Comment input handling
  onCommentKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      this.addComment();
    } else if (event.key === 'Escape') {
      this.showMentionDropdown = false;
    } else if (event.key === 'ArrowDown' && this.showMentionDropdown) {
      event.preventDefault();
      // Handle arrow navigation in mention dropdown
    } else if (event.key === 'ArrowUp' && this.showMentionDropdown) {
      event.preventDefault();
      // Handle arrow navigation in mention dropdown
    } else if (event.key === 'Enter' && this.showMentionDropdown) {
      event.preventDefault();
      // Select first mention if available
      if (this.filteredMentionUsers.length > 0) {
        this.selectMention(this.filteredMentionUsers[0], event.target as HTMLTextAreaElement);
      }
    }
  }

  onCommentInput(event: any): void {
    const text = event.target.value;
    const cursorPos = event.target.selectionStart;
    const textBeforeCursor = text.substring(0, cursorPos);
    const lastAtIndex = textBeforeCursor.lastIndexOf('@');
    
    if (lastAtIndex !== -1) {
      const textAfterAt = textBeforeCursor.substring(lastAtIndex + 1);
      if (!textAfterAt.includes(' ') && !textAfterAt.includes('\n')) {
        // Show mention suggestions
        this.mentionSearchTerm = textAfterAt;
        this.mentionStartPos = lastAtIndex;
        this.filteredMentionUsers = this.organizationMembers.filter(user => 
          this.getUserDisplayName(user).toLowerCase().includes(textAfterAt.toLowerCase())
        );
        this.showMentionDropdown = this.filteredMentionUsers.length > 0;
      } else {
        this.showMentionDropdown = false;
      }
    } else {
      this.showMentionDropdown = false;
    }
  }

  selectMention(user: OrganizationMember, eventOrTextarea: Event | HTMLTextAreaElement): void {
    let textarea: HTMLTextAreaElement;
    
    if (eventOrTextarea instanceof Event) {
      // Handle click event - find the textarea
      const target = eventOrTextarea.target as HTMLElement;
      const wrapper = target.closest('.comment-textarea-wrapper');
      textarea = wrapper?.querySelector('textarea') as HTMLTextAreaElement;
      
      if (!textarea) {
        console.error('Could not find textarea element');
        return;
      }
    } else {
      // Handle direct textarea reference
      textarea = eventOrTextarea;
    }
    
    const text = textarea.value;
    const beforeMention = text.substring(0, this.mentionStartPos);
    const afterMention = text.substring(textarea.selectionStart);
    const mentionText = `@${user.username}`;
    
    this.newComment = beforeMention + mentionText + ' ' + afterMention;
    this.showMentionDropdown = false;
    
    // Set cursor position after the mention
    setTimeout(() => {
      const newCursorPos = beforeMention.length + mentionText.length + 1;
      textarea.setSelectionRange(newCursorPos, newCursorPos);
      textarea.focus();
    }, 0);
  }

  // Mention processing
  processMentions(text: string): string {
    const result = text.replace(/@(\w+)/g, (match, username) => {
      const user = this.organizationMembers.find(u => 
        u.username.toLowerCase() === username.toLowerCase()
      );
      if (user) {
        const html = `<span class="user-mention" data-user-id="${user._id}" data-username="${user.username}">@${user.username}</span>`;
        return html;
      }
      return match;
    });
    return result;
  }

  // Strip HTML from text (for editing old comments that might contain HTML)
  stripHtmlFromText(text: string): string {
    if (!text) return '';
    
    // First, convert user-mention spans back to plain @username
    let cleanText = text.replace(/<span[^>]*class="user-mention"[^>]*>@(\w+)<\/span>/g, '@$1');
    
    // Convert <br> tags back to newlines
    cleanText = cleanText.replace(/<br\s*\/?>/gi, '\n');
    
    // Strip any remaining HTML tags
    cleanText = cleanText.replace(/<[^>]*>/g, '');
    
    // Decode HTML entities
    cleanText = cleanText.replace(/&lt;/g, '<');
    cleanText = cleanText.replace(/&gt;/g, '>');
    cleanText = cleanText.replace(/&amp;/g, '&');
    cleanText = cleanText.replace(/&quot;/g, '"');
    cleanText = cleanText.replace(/&#39;/g, "'");
    
    return cleanText.trim();
  }


  processMentionsAndNotify(text: string): void {
    // Note: Mention notifications are handled automatically by the backend
    // when the comment is added via the API endpoint
    // No frontend notification creation needed
  }

  // Utility functions
  getFormattedDescription(): SafeHtml {
    if (!this.task?.description) return this.sanitizer.bypassSecurityTrustHtml('<em>No description provided</em>');
    const processedText = this.processMentions(this.task.description).replace(/\n/g, '<br>');
    return this.sanitizer.bypassSecurityTrustHtml(processedText);
  }

  getFormattedComment(text: string): SafeHtml {
    const processedText = this.processMentions(text).replace(/\n/g, '<br>');
    return this.sanitizer.bypassSecurityTrustHtml(processedText);
  }

  getStatusDisplayName(status: string): string {
    const statusMap: { [key: string]: string } = {
      'todo': 'To Do',
      'in-progress': 'In Progress',
      'review': 'Review',
      'done': 'Done',
      'blocked': 'Blocked'
    };
    return statusMap[status] || status;
  }

  getUserDisplayName(user: any): string {
    if (!user) return '';
    return `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.username || user.email;
  }

  getUserInitials(user: any): string {
    if (!user) return '';
    console.log(user);
    return `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}`.toUpperCase();
  }

  getProjectName(projectId: string | { _id: string; name: string; project_number?: number }): string {
    // If projectId is already an object with name, return the name directly
    if (typeof projectId === 'object' && projectId !== null) {
      return projectId.name || 'Unknown Project';
    }
    
    // If projectId is a string, find the project in the projects array
    const project = this.projects.find(p => p._id === projectId);
    return project ? project.name : 'Unknown Project';
  }

  formatDate(date: string): string {
    if (!date) return '';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  }

  // Dropdown methods
  toggleStatusDropdown(): void {
    this.showStatusDropdown = !this.showStatusDropdown;
    if (this.showStatusDropdown) {
      this.positionStatusDropdown();
    }
    // Close other dropdowns
    this.showPriorityDropdown = false;
    this.showAssigneeDropdown = false;
  }

  togglePriorityDropdown(): void {
    this.showPriorityDropdown = !this.showPriorityDropdown;
    if (this.showPriorityDropdown) {
      this.positionPriorityDropdown();
    }
    // Close other dropdowns
    this.showStatusDropdown = false;
    this.showAssigneeDropdown = false;
  }

  toggleAssigneeDropdown(): void {
    this.showAssigneeDropdown = !this.showAssigneeDropdown;
    if (this.showAssigneeDropdown) {
      this.positionAssigneeDropdown();
      this.filterAssigneeOptions();
    }
    // Close other dropdowns
    this.showStatusDropdown = false;
    this.showPriorityDropdown = false;
  }

  onStatusDropdownBlur(): void {
    setTimeout(() => {
      this.showStatusDropdown = false;
    }, 200);
  }

  onPriorityDropdownBlur(): void {
    setTimeout(() => {
      this.showPriorityDropdown = false;
    }, 200);
  }

  positionStatusDropdown(): void {
    setTimeout(() => {
      const dropdown = document.querySelector('.status-dropdown .custom-dropdown-content') as HTMLElement;
      const container = document.querySelector('.status-dropdown .custom-dropdown-container') as HTMLElement;
      if (dropdown && container) {
        const rect = container.getBoundingClientRect();
        dropdown.style.left = rect.left + 'px';
        dropdown.style.top = (rect.bottom + 4) + 'px';
        dropdown.style.width = rect.width + 'px';
        dropdown.style.position = 'fixed';
        dropdown.style.zIndex = '1000';
      }
    }, 0);
  }

  positionPriorityDropdown(): void {
    setTimeout(() => {
      const dropdown = document.querySelector('.priority-dropdown .custom-dropdown-content') as HTMLElement;
      const container = document.querySelector('.priority-dropdown .custom-dropdown-container') as HTMLElement;
      if (dropdown && container) {
        const rect = container.getBoundingClientRect();
        dropdown.style.left = rect.left + 'px';
        dropdown.style.top = (rect.bottom + 4) + 'px';
        dropdown.style.width = rect.width + 'px';
        dropdown.style.position = 'fixed';
        dropdown.style.zIndex = '1000';
      }
    }, 0);
  }

  positionAssigneeDropdown(): void {
    setTimeout(() => {
      const dropdown = document.querySelector('.assign-dropdown-content') as HTMLElement;
      const container = document.querySelector('.assign-search-container') as HTMLElement;
      if (dropdown && container) {
        const rect = container.getBoundingClientRect();
        dropdown.style.left = rect.left + 'px';
        dropdown.style.top = (rect.bottom + 4) + 'px';
        dropdown.style.width = rect.width + 'px';
        dropdown.style.position = 'fixed';
        dropdown.style.zIndex = '1000';
      }
    }, 0);
  }

  selectStatus(status: string, displayName: string): void {
    this.task!.status = status as any;
    this.showStatusDropdown = false;
    this.updateTaskStatus();
  }

  selectPriority(priority: string, displayName: string): void {
    this.task!.priority = priority as any;
    this.showPriorityDropdown = false;
    this.updateTaskPriority();
  }

  getPriorityDisplayName(priority: string): string {
    const priorityMap: { [key: string]: string } = {
      'low': 'Low',
      'medium': 'Medium',
      'high': 'High',
      'urgent': 'Urgent'
    };
    return priorityMap[priority] || priority;
  }

  // Comment dropdown methods
  toggleCommentDropdown(commentId: string): void {
    // Close all other dropdowns first
    Object.keys(this.showCommentDropdown).forEach(id => {
      if (id !== commentId) {
        this.showCommentDropdown[id] = false;
      }
    });
    // Toggle the current dropdown
    this.showCommentDropdown[commentId] = !this.showCommentDropdown[commentId];
  }

  closeCommentDropdown(commentId: string): void {
    this.showCommentDropdown[commentId] = false;
  }

  closeAllCommentDropdowns(): void {
    this.showCommentDropdown = {};
  }
}