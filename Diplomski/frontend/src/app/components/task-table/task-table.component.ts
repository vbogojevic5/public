import { Component, Input, Output, EventEmitter, OnChanges } from '@angular/core';
import { Router } from '@angular/router';
import { CdkDragDrop, moveItemInArray, transferArrayItem } from '@angular/cdk/drag-drop';
import { Task } from '../../models/task.model';
import { Project } from '../../models/project.model';
import { TeamService } from '../../services/team.service';

export interface TaskColumn {
  id: string;
  title: string;
  status: string;
  color: string;
  tasks: Task[];
}

@Component({
  selector: 'app-task-table',
  templateUrl: './task-table.component.html',
  styleUrls: ['./task-table.component.css']
})
export class TaskTableComponent implements OnChanges {
  @Input() tasks: Task[] = [];
  @Input() projects: Project[] = [];
  @Input() loading = false;
  @Input() error: string | null = null;
  @Input() showProjectFilter = true;
  @Input() taskLimit = 10;
  
  @Output() taskDropped = new EventEmitter<{taskId: string, newStatus: string}>();
  @Output() taskClicked = new EventEmitter<string>();

  columns: TaskColumn[] = [
    { id: 'todo', title: 'To Do', status: 'todo', color: '#8B5CF6', tasks: [] },
    { id: 'in-progress', title: 'In Progress', status: 'in-progress', color: '#3B82F6', tasks: [] },
    { id: 'review', title: 'Review', status: 'review', color: '#F59E0B', tasks: [] },
    { id: 'done', title: 'Done', status: 'done', color: '#10B981', tasks: [] }
  ];

  // Filter properties
  selectedProjectId: string | null = null;
  selectedPriorities: string[] = ['low', 'medium', 'high', 'urgent'];
  selectedUsers: string[] = [];
  showProjectDropdown = false;
  showUserDropdown = false;
  assignSearchTerm = '';
  assignDropdownClicked = false;
  filteredTasks: Task[] = [];
  organizationMembers: any[] = [];
  filteredUsers: any[] = [];

  // Priority options
  priorityOptions = [
    { value: 'low', label: 'Low', color: '#10B981' },
    { value: 'medium', label: 'Medium', color: '#F59E0B' },
    { value: 'high', label: 'High', color: '#EF4444' },
    { value: 'urgent', label: 'Urgent', color: '#DC2626' }
  ];

  constructor(private router: Router, private teamService: TeamService) {
    this.loadOrganizationMembers();
  }

  ngOnChanges(): void {
    if (this.tasks) {
      this.applyFilters();
    }
  }

  applyFilters(): void {
    this.filteredTasks = this.tasks.filter(task => {
      // Project filter
      let projectMatch = true;
      if (this.selectedProjectId) {
        if (this.selectedProjectId === 'general') {
          // General Tasks: tasks without project_id
          projectMatch = !task.project_id;
        } else {
          // Specific project: match tasks with that project_id
          // Handle both cases: project_id as string or as object with _id property
          const taskProjectId = typeof task.project_id === 'string' 
            ? task.project_id 
            : task.project_id?._id;
          projectMatch = String(taskProjectId) === String(this.selectedProjectId);
        }
      }
      // If no project is selected (All Tasks), show all tasks regardless of project_id
      
      // Priority filter
      const priorityMatch = this.selectedPriorities.includes(task.priority);
      
      // User filter
      let userMatch = true;
      if (this.selectedUsers.length > 0) {
        // Check if any of the task's assigned users are in the selected users
        const taskUserIds = task.assigned_to.map(user => 
          typeof user === 'string' ? user : user._id
        );
        userMatch = this.selectedUsers.some(selectedUserId => 
          taskUserIds.includes(selectedUserId)
        );
      }
      
      return projectMatch && priorityMatch && userMatch;
    });
    
    this.organizeTasksByStatus(this.filteredTasks);
  }

  onProjectFilterChange(projectId: string): void {
    this.selectedProjectId = projectId === 'all' ? null : projectId;
    this.showProjectDropdown = false;
    this.applyFilters();
  }

  onPriorityToggle(priority: string): void {
    if (this.selectedPriorities.includes(priority)) {
      this.selectedPriorities = this.selectedPriorities.filter(p => p !== priority);
    } else {
      this.selectedPriorities.push(priority);
    }
    this.applyFilters();
  }

  isPrioritySelected(priority: string): boolean {
    return this.selectedPriorities.includes(priority);
  }

  // User filter methods
  loadOrganizationMembers(): void {
    this.teamService.getOrganizationMembers().subscribe({
      next: (res: any) => {
        if (res.success) {
          this.organizationMembers = res.data.members;
          this.filteredUsers = [...this.organizationMembers];
        }
      },
      error: () => {}
    });
  }

  toggleUserDropdown(): void {
    this.showUserDropdown = !this.showUserDropdown;
    if (this.showUserDropdown) {
      this.assignSearchTerm = '';
      this.filteredUsers = [...this.organizationMembers];
    }
  }

  onUserSearchChange(): void {
    const searchTerm = this.assignSearchTerm.toLowerCase();
    this.filteredUsers = this.organizationMembers.filter(member =>
      `${member.first_name} ${member.last_name}`.toLowerCase().includes(searchTerm) ||
      member.email.toLowerCase().includes(searchTerm)
    );
  }

  onUserSearchFocus(): void {
    this.assignDropdownClicked = false;
  }

  onUserDropdownClick(): void {
    this.assignDropdownClicked = true;
  }

  onUserSearchBlur(): void {
    setTimeout(() => { 
      if (!this.assignDropdownClicked) {
        this.showUserDropdown = false; 
      }
      this.assignDropdownClicked = false;
    }, 500);
  }

  onUserSelectionChange(user: any, event: Event): void {
    event.stopPropagation();
    const userId = user._id;
    if (this.selectedUsers.includes(userId)) {
      this.selectedUsers = this.selectedUsers.filter(id => id !== userId);
    } else {
      this.selectedUsers.push(userId);
    }
    this.applyFilters();
    // Don't close dropdown - let user select multiple users
  }

  isUserSelected(userId: string): boolean {
    return this.selectedUsers.includes(userId);
  }

  onAllUsersToggle(): void {
    if (this.selectedUsers.length === this.organizationMembers.length) {
      this.selectedUsers = [];
    } else {
      this.selectedUsers = this.organizationMembers.map(user => user._id);
    }
    this.applyFilters();
    // Don't close dropdown - let user see the selection change
  }

  isAllUsersSelected(): boolean {
    return this.selectedUsers.length === this.organizationMembers.length && this.organizationMembers.length > 0;
  }

  onProjectDropdownClick(): void {
    this.showProjectDropdown = !this.showProjectDropdown;
  }

  onProjectDropdownBlur(): void {
    setTimeout(() => {
      this.showProjectDropdown = false;
    }, 150);
  }

  getSelectedProjectName(): string {
    if (!this.selectedProjectId) {
      return 'All Tasks';
    }
    if (this.selectedProjectId === 'general') {
      return 'General Tasks';
    }
    const project = this.projects.find(p => p._id === this.selectedProjectId);
    return project ? project.name : 'All Tasks';
  }


  organizeTasksByStatus(tasks: Task[]): void {
    // Reset all columns
    this.columns.forEach(column => column.tasks = []);

    // Group tasks by status
    tasks.forEach(task => {
      const column = this.columns.find(col => col.status === task.status);
      if (column) {
        column.tasks.push(task);
      }
    });

    // Apply task limit to each column
    this.columns.forEach(column => {
      if (column.tasks.length > this.taskLimit) {
        column.tasks = column.tasks.slice(0, this.taskLimit);
      }
    });
  }


  onTaskDrop(event: CdkDragDrop<Task[]>): void {
    if (event.previousContainer === event.container) {
      // Reorder within the same column
      moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
    } else {
      // Move between columns
      const task = event.previousContainer.data[event.previousIndex];
      const newStatus = event.container.id;
      const previousStatus = event.previousContainer.id;
      
      // Calculate the correct insertion index
      const insertionIndex = Math.min(event.currentIndex, event.container.data.length);
      
      // Handle task limit management
      this.handleTaskLimitManagement(task, previousStatus, newStatus, insertionIndex);
      
      // First move the task in the UI for immediate feedback
      transferArrayItem(
        event.previousContainer.data,
        event.container.data,
        event.previousIndex,
        insertionIndex
      );
      
      // Update the task's status in the UI
      (task as Task).status = newStatus as 'todo' | 'in-progress' | 'review' | 'done' | 'blocked';
      
      // Emit event to parent component
      this.taskDropped.emit({ taskId: task._id, newStatus });
    }
  }

  getStatusColor(status: string): string {
    const column = this.columns.find(col => col.status === status);
    return column ? column.color : '#6B7280';
  }

  getPriorityClass(priority: string): string {
    return `priority-${priority}`;
  }

  getTypeClass(type: string): string {
    return `type-${type}`;
  }

  formatDate(date: string): string {
    if (!date) return '';
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    });
  }

  getUserInitials(user: any): string {
    if (!user) return '';
    return `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}`.toUpperCase();
  }

  getUserDisplayName(user: any): string {
    if (!user) return '';
    return `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.username || user.email;
  }

  trackByTaskId(index: number, task: Task): string {
    return task._id;
  }


  openTaskDetail(taskId: string): void {
    this.taskClicked.emit(taskId);
  }

  getConnectedDropLists(): string[] {
    return this.columns.map(column => column.status);
  }

  onTaskCardClick(event: Event, taskId: string): void {
    // Only navigate if it's not a drag operation
    if (!event.defaultPrevented) {
      this.openTaskDetail(taskId);
    }
  }

  sortPredicate = (index: number, item: any) => {
    // Always allow sorting to prevent positioning issues
    return true;
  }

  getTotalTasksForStatus(status: string): number {
    return this.filteredTasks.filter(task => task.status === status).length;
  }

  handleTaskLimitManagement(movedTask: Task, previousStatus: string, newStatus: string, insertionIndex: number): void {
    const previousColumn = this.columns.find(col => col.status === previousStatus);
    const newColumn = this.columns.find(col => col.status === newStatus);
    
    if (!previousColumn || !newColumn) return;

    // Get all tasks for the previous status (including those not currently displayed)
    const allPreviousTasks = this.filteredTasks.filter(task => task.status === previousStatus);
    const totalPreviousTasks = allPreviousTasks.length;
    
    // If the previous column had more tasks than the limit, we need to fill the gap
    if (totalPreviousTasks > this.taskLimit) {
      // Find the next task that should be displayed (the one that wasn't shown before)
      const displayedTasks = previousColumn.tasks;
      const nextTaskToShow = allPreviousTasks.find(task => 
        !displayedTasks.some(displayed => displayed._id === task._id) && 
        task._id !== movedTask._id
      );
      
      if (nextTaskToShow) {
        // Add the next task to fill the gap
        previousColumn.tasks.push(nextTaskToShow);
      }
    }

    // If the new column is already at the limit, we need to handle the overflow
    if (newColumn.tasks.length >= this.taskLimit) {
      // Remove the newest task (last in the array) to make room
      const removedTask = newColumn.tasks.pop();
      
      if (removedTask) {
        // Simply remove the task from display - don't change its status
        // The task remains in the same status but is hidden from the column
        // This maintains the limit while keeping the task in its original status
        console.log(`Hidden task ${removedTask.title} from ${newStatus} column due to limit`);
      }
    }
  }

}