import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { TaskService } from '../../services/task.service';
import { Task, TaskCreateRequest } from '../../models/task.model';
import { ProjectService } from '../../services/project.service';
import { Project } from '../../models/project.model';
import { AuthService, User } from '../../services/auth.service';
import { OrganizationService } from '../../services/organization.service';
import { TeamService, Team, OrganizationMember } from '../../services/team.service';
import { Organization } from '../../models/organization.model';


@Component({
  selector: 'app-user-tasks',
  templateUrl: './user-tasks.component.html',
  styleUrls: ['./user-tasks.component.css']
})
export class UserTasksComponent implements OnInit {
  allTasks: Task[] = [];
  loading = true;
  error: string | null = null;

  projects: Project[] = [];
  organizationMembers: OrganizationMember[] = [];
  organization: Organization | null = null;
  availableTaskTypes: string[] = ['task', 'bug', 'feature', 'improvement', 'epic']; // Default fallback
  teams: Team[] = [];

  // Modal state
  showCreateModal = false;
  showSettingsModal = false;
  createTaskLoading = false;
  createTaskError: string | null = null;

  // Task display settings
  taskLimit = 10;

  // Assign dropdown state
  showAssignDropdown = false;
  assignSearchTerm = '';
  selectedTeams: string[] = [];
  selectedUsers: string[] = [];
  filteredTeams: Team[] = [];
  filteredUsers: OrganizationMember[] = [];

  // Custom dropdown states
  showProjectDropdown = false;
  showTypeDropdown = false;
  selectedProjectName = '';
  selectedTypeName = '';

  // Create task form data
  createTaskForm = {
    title: '',
    description: '',
    assigned_to: [] as string[],
    start_date: '',
    due_date: '',
    project_id: '',
    priority: 'medium' as 'low' | 'medium' | 'high' | 'urgent',
    type: 'task' as 'task' | 'bug' | 'feature' | 'improvement' | 'epic'
  };

  currentUser: User | null = null;

  constructor(
    private taskService: TaskService,
    private projectService: ProjectService,
    private authService: AuthService,
    private organizationService: OrganizationService,
    private teamService: TeamService,
    private router: Router
  ) {
    this.currentUser = this.authService.getCurrentUser();
  }

  ngOnInit(): void {
    // Load task limit from localStorage
    const savedTaskLimit = localStorage.getItem('taskLimit');
    if (savedTaskLimit) {
      this.taskLimit = parseInt(savedTaskLimit, 10) || 10;
    }
    
    this.loadTasks();
    this.loadProjects();
    this.loadOrganizationMembers();
    this.loadOrganization();
    this.loadTeams();
    
    // Add click outside listener
    document.addEventListener('click', (event) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.assign-dropdown') && this.showAssignDropdown) {
        this.showAssignDropdown = false;
      }
      if (!target.closest('.custom-dropdown') && (this.showProjectDropdown || this.showTypeDropdown)) {
        this.showProjectDropdown = false;
        this.showTypeDropdown = false;
      }
    });
  }

  loadTasks(): void {
    this.loading = true;
    this.error = null;

    this.taskService.getTasks({ limit: 100 }).subscribe({
      next: (response) => {
        if (response.success) {
          this.allTasks = response.data.tasks;
        }
        this.loading = false;
      },
      error: (error) => {
        this.error = 'Failed to load tasks';
        this.loading = false;
        console.error('Error loading tasks:', error);
      }
    });
  }

  loadProjects(): void {
    this.projectService.getProjects({ limit: 100 }).subscribe({
      next: (response) => {
        if (response.success) {
          this.projects = response.data.projects;
          // Initialize selected names
          this.updateSelectedNames();
        }
      },
      error: (error) => {
        console.error('Error loading projects:', error);
      }
    });
  }

  updateSelectedNames(): void {
    // Update project name
    if (this.createTaskForm.project_id) {
      const project = this.projects.find(p => p._id === this.createTaskForm.project_id);
      this.selectedProjectName = project ? project.name : '';
    } else {
      this.selectedProjectName = '';
    }

    // Update type name
    const typeNames = {
      'task': 'Task',
      'bug': 'Bug',
      'feature': 'Feature',
      'improvement': 'Improvement',
      'epic': 'Epic'
    };
    this.selectedTypeName = typeNames[this.createTaskForm.type] || 'Task';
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

  loadTeams(): void {
    this.teamService.getTeams().subscribe({
      next: (response) => {
        if (response.success) {
          this.teams = response.data.teams;
          this.filteredTeams = [...this.teams];
        }
      },
      error: (error) => {
        console.error('Error loading teams:', error);
      }
    });
  }

  // Task table event handlers
  onTaskDropped(event: {taskId: string, newStatus: string}): void {
    // Update task status on the server
    this.taskService.updateTaskStatus(event.taskId, { status: event.newStatus as any }).subscribe({
      next: (response) => {
        if (!response.success) {
          // Reload tasks if server update failed
          this.loadTasks();
          console.error('Failed to update task status on server');
        } else {
          // Update local task data
          const task = this.allTasks.find(t => t._id === event.taskId);
          if (task) {
            task.status = event.newStatus as any;
          }
        }
      },
      error: (error) => {
        // Reload tasks if server update failed
        this.loadTasks();
        console.error('Error updating task status:', error);
      }
    });
  }

  getUserDisplayName(user: any): string {
    if (!user) return '';
    return `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.username || user.email;
  }

  openTaskDetail(taskId: string): void {
    this.router.navigate(['/task', taskId]);
  }

  // Modal methods
  openCreateModal(): void {
    this.showCreateModal = true;
    this.resetCreateForm();
  }

  closeCreateModal(): void {
    this.showCreateModal = false;
  }

  resetCreateForm(): void {
    this.createTaskForm = {
      title: '',
      description: '',
      assigned_to: [],
      start_date: '',
      due_date: '',
      project_id: '',
      priority: 'medium',
      type: 'task'
    };
    this.selectedTeams = [];
    this.selectedUsers = [];
    this.assignSearchTerm = '';
    this.showAssignDropdown = false;
    this.showProjectDropdown = false;
    this.showTypeDropdown = false;
    this.selectedProjectName = 'General Task';
    this.selectedTypeName = 'Task';
    this.createTaskError = null;
  }

  // Use modal-create-task outputs instead
  onTaskCreated(task: Task): void {
    // Reload tasks from server to get the latest data including proper display_number
    this.loadTasks();
  }

  onProjectChange(): void {
    if (this.createTaskForm.project_id) {
      const selectedProject = this.projects.find(p => p._id === this.createTaskForm.project_id);
      if (selectedProject && selectedProject.assignees) {
        // Auto-select all project members
        const projectMemberIds = selectedProject.assignees.map(assignee => assignee._id);
        this.selectedUsers = [...projectMemberIds];
        this.updateAssignedToForm();
      }
    } else {
      // Clear selections when no project is selected
      this.selectedUsers = [];
      this.selectedTeams = [];
      this.updateAssignedToForm();
    }
  }



  // Assign dropdown methods
  toggleAssignDropdown(): void {
    this.showAssignDropdown = !this.showAssignDropdown;
    if (this.showAssignDropdown) {
      this.filterAssignOptions();
      this.positionDropdown();
    }
    // Close other dropdowns
    this.showProjectDropdown = false;
    this.showTypeDropdown = false;
  }

  positionDropdown(): void {
    setTimeout(() => {
      const dropdown = document.querySelector('.assign-dropdown-content') as HTMLElement;
      const container = document.querySelector('.assign-dropdown') as HTMLElement;
      if (dropdown && container) {
        const rect = container.getBoundingClientRect();
        dropdown.style.left = rect.left + 'px';
        dropdown.style.top = (rect.bottom + 4) + 'px';
        dropdown.style.width = rect.width + 'px';
      }
    }, 0);
  }

  onAssignSearchBlur(): void {
    // Only close if not clicking on dropdown content
    setTimeout(() => {
      if (!document.querySelector('.assign-dropdown-content:hover')) {
        this.showAssignDropdown = false;
      }
    }, 100);
  }

  filterAssignOptions(): void {
    const searchTerm = this.assignSearchTerm.toLowerCase();
    
    this.filteredTeams = this.teams.filter(team => 
      team.name.toLowerCase().includes(searchTerm)
    );
    
    this.filteredUsers = this.organizationMembers.filter(user => 
      this.getUserDisplayName(user).toLowerCase().includes(searchTerm)
    );
    
    if (this.showAssignDropdown) {
      this.positionDropdown();
    }
  }

  onTeamSelectionChange(team: Team, event: any): void {
    if (event.target.checked) {
      if (!this.selectedTeams.includes(team._id)) {
        this.selectedTeams.push(team._id);
        // Auto-select all team members
        team.members.forEach(member => {
          const userId = typeof member.user_id === 'string' ? member.user_id : (member.user_id?._id || '');
          if (userId && !this.selectedUsers.includes(userId)) {
            this.selectedUsers.push(userId);
          }
        });
      }
    } else {
      this.selectedTeams = this.selectedTeams.filter(id => id !== team._id);
      // Remove team members from selection
      team.members.forEach(member => {
          const userId = typeof member.user_id === 'string' ? member.user_id : member.user_id._id;
        if (userId) {
          this.selectedUsers = this.selectedUsers.filter(id => id !== userId);
        }
      });
    }
    this.updateAssignedToForm();
  }

  onUserSelectionChange(user: OrganizationMember, event: any): void {
    if (event.target.checked) {
      if (!this.selectedUsers.includes(user._id)) {
        this.selectedUsers.push(user._id);
      }
    } else {
      this.selectedUsers = this.selectedUsers.filter(id => id !== user._id);
      
      // Check if this user was part of any selected team and unselect that team
      this.selectedTeams = this.selectedTeams.filter(teamId => {
        const team = this.teams.find(t => t._id === teamId);
        if (team) {
          const teamMemberIds = team.members.map(member => 
            typeof member.user_id === 'string' ? member.user_id : member.user_id._id
          );
          // If this user was part of this team, check if all team members are still selected
          if (teamMemberIds.includes(user._id)) {
            const allTeamMembersSelected = teamMemberIds.every(memberId => 
              memberId && this.selectedUsers.includes(memberId)
            );
            return allTeamMembersSelected;
          }
        }
        return true;
      });
    }
    this.updateAssignedToForm();
  }

  isTeamSelected(teamId: string): boolean {
    return this.selectedTeams.includes(teamId);
  }

  isUserSelected(userId: string): boolean {
    return this.selectedUsers.includes(userId);
  }

  updateAssignedToForm(): void {
    // This method updates the form's assigned_to field for display purposes
    this.createTaskForm.assigned_to = [...this.selectedUsers];
  }

  // Custom dropdown methods
  toggleProjectDropdown(): void {
    this.showProjectDropdown = !this.showProjectDropdown;
    if (this.showProjectDropdown) {
      this.positionProjectDropdown();
    }
    // Close other dropdowns
    this.showTypeDropdown = false;
    this.showAssignDropdown = false;
  }

  toggleTypeDropdown(): void {
    this.showTypeDropdown = !this.showTypeDropdown;
    if (this.showTypeDropdown) {
      this.positionTypeDropdown();
    }
    // Close other dropdowns
    this.showProjectDropdown = false;
    this.showAssignDropdown = false;
  }

  positionProjectDropdown(): void {
    setTimeout(() => {
      const dropdown = document.querySelector('.custom-dropdown-content') as HTMLElement;
      const container = document.querySelector('.custom-dropdown') as HTMLElement;
      if (dropdown && container) {
        const rect = container.getBoundingClientRect();
        dropdown.style.left = rect.left + 'px';
        dropdown.style.top = (rect.bottom + 4) + 'px';
        dropdown.style.width = rect.width + 'px';
      }
    }, 0);
  }

  positionTypeDropdown(): void {
    setTimeout(() => {
      const dropdowns = document.querySelectorAll('.custom-dropdown-content');
      const dropdown = dropdowns[dropdowns.length - 1] as HTMLElement;
      const containers = document.querySelectorAll('.custom-dropdown');
      const container = containers[containers.length - 1] as HTMLElement;
      if (dropdown && container) {
        const rect = container.getBoundingClientRect();
        dropdown.style.left = rect.left + 'px';
        dropdown.style.top = (rect.bottom + 4) + 'px';
        dropdown.style.width = rect.width + 'px';
      }
    }, 0);
  }

  onProjectDropdownBlur(): void {
    setTimeout(() => {
      if (!document.querySelector('.custom-dropdown-content:hover')) {
        this.showProjectDropdown = false;
      }
    }, 100);
  }

  onTypeDropdownBlur(): void {
    setTimeout(() => {
      if (!document.querySelector('.custom-dropdown-content:hover')) {
        this.showTypeDropdown = false;
      }
    }, 100);
  }

  selectProject(projectId: string, projectName: string): void {
    this.createTaskForm.project_id = projectId;
    this.selectedProjectName = projectName;
    this.showProjectDropdown = false;
    this.onProjectChange();
  }

  selectType(typeValue: string, typeName: string): void {
    this.createTaskForm.type = typeValue as any;
    this.selectedTypeName = typeName;
    this.showTypeDropdown = false;
  }

  // Settings modal methods
  openSettingsModal(): void {
    this.showSettingsModal = true;
  }

  closeSettingsModal(): void {
    this.showSettingsModal = false;
  }

  onSettingsChanged(newTaskLimit: number): void {
    this.taskLimit = newTaskLimit;
    // Save to localStorage for persistence
    localStorage.setItem('taskLimit', newTaskLimit.toString());
  }

}