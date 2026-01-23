import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ProjectService } from '../../services/project.service';
import { TaskService } from '../../services/task.service';
import { OrganizationService } from '../../services/organization.service';
import { TeamService } from '../../services/team.service';
import { Project, User } from '../../models/project.model';
import { Task } from '../../models/task.model';
import { Organization } from '../../models/organization.model';


@Component({
  selector: 'app-project-detail',
  templateUrl: './project-detail.component.html',
  styleUrls: ['./project-detail.component.css']
})
export class ProjectDetailComponent implements OnInit, OnDestroy {
  project: Project | null = null;
  projectTasks: Task[] = [];
  organization: Organization | null = null;
  availableTaskTypes: string[] = ['task', 'bug', 'feature', 'improvement', 'epic']; // Default fallback
  loading = true;
  error: string | null = null;
  projectId: string | null = null;
  
  // View switcher
  viewMode: 'table' | 'timeline' = 'table';
  
  // Create task modal
  showCreateModal = false;
  createTaskLoading = false;
  createTaskError = '';
  createTaskForm = {
    title: '',
    description: '',
    type: 'task' as string,
    priority: 'medium' as 'low' | 'medium' | 'high' | 'urgent',
    start_date: '',
    due_date: '',
    assigned_to: [] as string[],
    assigned_teams: [] as string[]
  };

  // Edit project modal
  showEditProjectModal = false;
  savingProject = false;
  editingProject: any = {
    name: '',
    description: '',
    client: '',
    start_date: '',
    end_date: ''
  };

  // Delete project modal
  showDeleteProjectModal = false;
  deletingProject = false;
  deleteError: string | null = null;

  // Assignment dropdown
  showAssignDropdown = false;
  showTypeDropdown = false;
  assignSearchTerm = '';
  selectedTypeName = 'Task';
  teams: any[] = [];
  users: any[] = [];
  filteredTeams: any[] = [];
  filteredUsers: any[] = [];
  
  // Progress calculation
  progressPercentage = 0;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private projectService: ProjectService,
    private taskService: TaskService,
    private organizationService: OrganizationService,
    private teamService: TeamService
  ) {}

  ngOnInit(): void {
    this.route.params.subscribe(params => {
      this.projectId = params['id'];
      if (this.projectId) {
        this.loadProject();
        this.loadProjectTasks();
        this.loadOrganization();
      }
    });

    // Refresh progress when window regains focus (returning from task detail)
    window.addEventListener('focus', this.refreshProgress.bind(this));
  }

  ngOnDestroy(): void {
    // Clean up event listener
    window.removeEventListener('focus', this.refreshProgress.bind(this));
  }

  loadProject(): void {
    if (!this.projectId) return;
    
    this.loading = true;
    this.error = null;
    
    this.projectService.getProject(this.projectId).subscribe({
      next: (response) => {
        if (response.success) {
          this.project = response.data.project;
          this.calculateProgress();
        } else {
          this.error = 'Failed to load project';
        }
        this.loading = false;
      },
      error: (error) => {
        this.error = 'Failed to load project';
        this.loading = false;
        console.error('Error loading project:', error);
      }
    });
  }

  loadProjectTasks(): void {
    if (!this.projectId) return;
    
    this.taskService.getTasks({ 
      project_id: this.projectId,
      limit: 1000 
    }).subscribe({
      next: (response) => {
        if (response.success) {
          this.projectTasks = response.data.tasks;
          this.calculateProgress();
        }
      },
      error: (error) => {
        console.error('Error loading project tasks:', error);
      }
    });
  }

  loadOrganization(): void {
    this.organizationService.getCurrentOrganization().subscribe({
      next: (response: any) => {
        this.organization = response.data.organization;
        // Update available task types from organization
        if (this.organization?.task_types && this.organization.task_types.length > 0) {
          this.availableTaskTypes = this.organization.task_types;
        }
      },
      error: (error: any) => {
        console.error('Error loading organization:', error);
      }
    });
  }


  calculateProgress(): void {
    if (!this.projectTasks || this.projectTasks.length === 0) {
      this.progressPercentage = 0;
      return;
    }

    const completedTasks = this.projectTasks.filter(task => task.status === 'done').length;
    this.progressPercentage = Math.round((completedTasks / this.projectTasks.length) * 100);
  }

  switchView(mode: 'table' | 'timeline'): void {
    this.viewMode = mode;
  }

  getUserInitials(user: User): string {
    if (!user) return '';
    return `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}`.toUpperCase();
  }

  getUserDisplayName(user: User): string {
    if (!user) return '';
    return `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.username || user.email;
  }

  formatDate(date: string): string {
    if (!date) return '';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  getStatusColor(status: string): string {
    const statusColors: { [key: string]: string } = {
      'todo': '#8B5CF6',
      'in-progress': '#3B82F6',
      'review': '#F59E0B',
      'done': '#10B981',
      'blocked': '#EF4444',
      'planning': '#6B7280',
      'active': '#10B981',
      'on-hold': '#F59E0B',
      'completed': '#10B981',
      'archived': '#6B7280'
    };
    return statusColors[status] || '#6B7280';
  }


  goBack(): void {
    this.router.navigate(['/dashboard/projects']);
  }

  viewUserProfile(user: User): void {
    this.router.navigate(['/profile', user._id]);
  }

  viewTaskDetail(taskId: string): void {
    this.router.navigate(['/task', taskId]);
  }

  // Refresh progress when returning from task detail
  refreshProgress(): void {
    this.calculateProgress();
  }

  // Task table event handlers
  onTaskDropped(event: {taskId: string, newStatus: string}): void {
    // Update task status on the server
    this.taskService.updateTaskStatus(event.taskId, { status: event.newStatus as any }).subscribe({
      next: (response) => {
        if (!response.success) {
          // Reload tasks if server update failed
          this.loadProjectTasks();
          console.error('Failed to update task status on server');
        } else {
          // Update local task data
          const task = this.projectTasks.find(t => t._id === event.taskId);
          if (task) {
            task.status = event.newStatus as any;
            this.calculateProgress();
          }
        }
      },
      error: (error) => {
        // Reload tasks if server update failed
        this.loadProjectTasks();
        console.error('Error updating task status:', error);
      }
    });
  }

  getProjectInitials(): string {
    if (!this.project) return '';
    return this.project.name.substring(0, 2).toUpperCase();
  }

  // Create Task Modal Methods
  openCreateTaskModal(): void {
    this.showCreateModal = true;
    this.createTaskError = '';
  }

  closeCreateTaskModal(): void {
    this.showCreateModal = false;
    this.showAssignDropdown = false;
    this.showTypeDropdown = false;
    this.createTaskError = '';
  }

  resetCreateTaskForm(): void {
    this.createTaskForm = {
      title: '',
      description: '',
      type: 'task' as 'task' | 'bug' | 'feature' | 'improvement' | 'epic',
      priority: 'medium' as 'low' | 'medium' | 'high' | 'urgent',
      start_date: '',
      due_date: '',
      assigned_to: [],
      assigned_teams: []
    };
    this.selectedTypeName = 'Task';
    this.assignSearchTerm = '';
  }

  loadTeamsAndUsers(): void {
    // Load teams
    this.teamService.getTeams().subscribe({
      next: (response: any) => {
        if (response.success) {
          this.teams = response.data.teams;
          this.filteredTeams = [...this.teams];
        }
      },
      error: (error: any) => {
        console.error('Error loading teams:', error);
      }
    });

    // Load organization members
    this.teamService.getOrganizationMembers().subscribe({
      next: (response: any) => {
        if (response.success) {
          this.users = response.data.members;
          this.filteredUsers = [...this.users];
        }
      },
      error: (error: any) => {
        console.error('Error loading organization members:', error);
      }
    });
  }

  // Type selection methods
  selectType(type: string, displayName: string): void {
    this.createTaskForm.type = type as any;
    this.selectedTypeName = displayName;
    this.showTypeDropdown = false;
  }

  toggleTypeDropdown(): void {
    this.showTypeDropdown = !this.showTypeDropdown;
    this.showAssignDropdown = false;
  }

  onTypeDropdownBlur(): void {
    setTimeout(() => {
      this.showTypeDropdown = false;
    }, 200);
  }

  // Assignment methods
  filterAssignOptions(): void {
    const searchTerm = this.assignSearchTerm.toLowerCase();
    this.filteredTeams = this.teams.filter(team => 
      team.name.toLowerCase().includes(searchTerm)
    );
    this.filteredUsers = this.users.filter(user => 
      this.getUserDisplayName(user).toLowerCase().includes(searchTerm)
    );
  }

  toggleAssignDropdown(): void {
    this.showAssignDropdown = !this.showAssignDropdown;
    this.showTypeDropdown = false;
  }

  onAssignSearchBlur(): void {
    setTimeout(() => {
      this.showAssignDropdown = false;
    }, 200);
  }

  isTeamSelected(teamId: string): boolean {
    return this.createTaskForm.assigned_teams.includes(teamId);
  }

  isUserSelected(userId: string): boolean {
    return this.createTaskForm.assigned_to.includes(userId);
  }

  onTeamSelectionChange(team: any, event: any): void {
    if (event.target.checked) {
      this.createTaskForm.assigned_teams.push(team._id);
    } else {
      this.createTaskForm.assigned_teams = this.createTaskForm.assigned_teams.filter(id => id !== team._id);
    }
  }

  onUserSelectionChange(user: any, event: any): void {
    if (event.target.checked) {
      this.createTaskForm.assigned_to.push(user._id);
    } else {
      this.createTaskForm.assigned_to = this.createTaskForm.assigned_to.filter(id => id !== user._id);
    }
  }


  onTaskCreated(task: Task): void {
    // Always reload project tasks to get the latest data including proper display_number
    this.loadProjectTasks();
  }

  // Edit project modal methods
  canEditProject(): boolean {
    // Add logic to determine if user can edit project
    // For now, return true - you can add proper permission checks later
    return true;
  }

  openEditProjectModal(): void {
    this.showEditProjectModal = true;
    this.populateProjectForm();
  }

  closeEditProjectModal(): void {
    this.showEditProjectModal = false;
  }

  populateProjectForm(): void {
    if (this.project) {
      this.editingProject = {
        name: this.project.name,
        description: this.project.description || '',
        client: this.project.client || '',
        start_date: this.project.start_date ? this.formatDateForInput(this.project.start_date) : '',
        end_date: this.project.end_date ? this.formatDateForInput(this.project.end_date) : ''
      };
    }
  }

  formatDateForInput(dateString: string): string {
    const date = new Date(dateString);
    return date.toISOString().split('T')[0];
  }

  saveProject(): void {
    if (this.editingProject.name?.trim() && this.project) {
      this.savingProject = true;
      
      const updateData = {
        name: this.editingProject.name,
        description: this.editingProject.description,
        client: this.editingProject.client,
        start_date: this.editingProject.start_date || null,
        end_date: this.editingProject.end_date || null
      };

      this.projectService.updateProject(this.project._id, updateData).subscribe({
        next: (response) => {
          if (response.success) {
            this.project = response.data.project;
            this.closeEditProjectModal();
            this.savingProject = false;
          }
        },
        error: (error) => {
          console.error('Error updating project:', error);
          this.savingProject = false;
        }
      });
    }
  }

  openDeleteProjectModal(): void {
    this.deleteError = null;
    this.showDeleteProjectModal = true;
  }

  closeDeleteProjectModal(): void {
    this.showDeleteProjectModal = false;
    this.deleteError = null;
  }

  deleteProject(): void {
    if (!this.project) return;

    this.deletingProject = true;
    const taskCount = this.projectTasks.length;

    this.projectService.deleteProject(this.project._id).subscribe({
      next: (response) => {
        if (response.success) {
          this.deletingProject = false;
          this.showDeleteProjectModal = false;
          // Navigate back to projects list
          this.router.navigate(['/dashboard/projects']);
        }
      },
      error: (error) => {
        console.error('Error deleting project:', error);
        this.deletingProject = false;
        this.deleteError = error.error?.message || error.message || 'Error deleting project. Please try again.';
      }
    });
  }
}