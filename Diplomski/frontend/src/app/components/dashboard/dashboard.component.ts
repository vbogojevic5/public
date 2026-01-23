import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ProjectService } from '../../services/project.service';
import { TaskService } from '../../services/task.service';
import { AuthService, User } from '../../services/auth.service';
import { OrganizationService, CreateInvitationRequest } from '../../services/organization.service';
import { NotificationService } from '../../services/notification.service';
import { TeamService, Team, OrganizationMember } from '../../services/team.service';
import { CurrentOrganizationService } from '../../services/current-organization.service';
import { Project } from '../../models/project.model';
import { Task, TaskCreateRequest } from '../../models/task.model';
import { Organization } from '../../models/organization.model';
import { Observable, forkJoin } from 'rxjs';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit, OnDestroy {
  currentUser$: Observable<User | null>;
  projects: Project[] = [];
  tasks: Task[] = [];
  recentTasks: Task[] = [];
  organization: Organization | null = null;
  availableTaskTypes: string[] = ['task', 'bug', 'feature', 'improvement', 'epic']; // Default fallback
  loading = true;
  error: string | null = null;

  // Dashboard stats
  stats = {
    totalProjects: 0,
    activeProjects: 0,
    totalTasks: 0,
    completedTasks: 0,
    overdueTasks: 0,
    myTasks: 0
  };

  // Modal state
  showCreateModal = false;
  createProjectLoading = false;
  showInviteModal = false;
  inviteLoading = false;
  inviteError: string | null = null;
  showCreateTaskModal = false;
  createTaskLoading = false;
  createTaskError: string | null = null;
  showCreateOrganizationModal = false;
  
  // Create project form data
  createProjectForm = {
    name: '',
    description: '',
    client: '',
    start_date: '',
    end_date: ''
  };

  // Invite people form data
  inviteForm = {
    email: ''
  };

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

  // Additional data
  organizationMembers: OrganizationMember[] = [];
  teams: Team[] = [];

  // User permissions
  canInviteToOrganization = false;
  canCreateProject = false;
  canCreateTask = false;
  canManageOrganization = false;
  hasNoOrganizations = false;
  pendingInvitations: any[] = [];

  constructor(
    private projectService: ProjectService,
    private taskService: TaskService,
    private authService: AuthService,
    private organizationService: OrganizationService,
    private notificationService: NotificationService,
    private teamService: TeamService,
    private currentOrganizationService: CurrentOrganizationService,
    private formBuilder: FormBuilder,
    private router: Router
  ) {
    this.currentUser$ = this.authService.currentUser$;
  }

  ngOnInit(): void {
    this.checkUserOrganizations();
    this.loadDashboardData();
    this.loadOrganization();
    this.checkUserPermissions();
    
    // Only load organization data if user has organizations
    if (!this.hasNoOrganizations) {
      this.loadOrganizationMembers();
      this.loadTeams();
    }
    
    // Subscribe to organization changes
    this.currentOrganizationService.currentOrganizationId$.subscribe(orgId => {
      if (orgId) {
        console.log('Dashboard: Organization changed to:', orgId);
        this.handleOrganizationChange({ organizationId: orgId });
      }
    });
    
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

  loadDashboardData(): void {
    this.loading = true;
    this.error = null;

    // Check if user has organizations first
    this.currentUser$.subscribe(user => {
      if (!user || !user.organizations || user.organizations.length === 0) {
        // User has no organizations, skip loading projects and tasks
        this.projects = [];
        this.tasks = [];
        this.calculateStats();
        this.loading = false;
        return;
      }

      // Load projects and tasks in parallel for users with organizations
      forkJoin({
        projects: this.projectService.getProjects({ limit: 10 }),
        tasks: this.taskService.getTasks({ limit: 20 })
      }).subscribe({
        next: (data) => {
          this.projects = data.projects.data.projects;
          this.tasks = data.tasks.data.tasks;
          this.recentTasks = data.tasks.data.tasks; // Set recentTasks for priority chart
          this.calculateStats();
          this.loading = false;
        },
        error: (error) => {
          this.error = 'Failed to load dashboard data';
          this.loading = false;
          console.error('Dashboard error:', error);
        }
      });
    });
  }

  calculateStats(): void {
    this.stats.totalProjects = this.projects.length;
    this.stats.activeProjects = this.projects.filter(p => p.status === 'active').length;
    this.stats.totalTasks = this.tasks.length;
    this.stats.completedTasks = this.tasks.filter(t => t.status === 'done').length;
    this.stats.overdueTasks = this.tasks.filter(t => 
      t.due_date && new Date(t.due_date) < new Date() && t.status !== 'done'
    ).length;

    // Get current user to filter their tasks
    this.currentUser$.subscribe(user => {
      if (user && user.organizations && user.organizations.length > 0) {
        this.stats.myTasks = this.tasks.filter(t => 
          t.assigned_to?.some(assignee => assignee._id === user._id)
        ).length;
      } else {
        // User has no organizations, no tasks to show
        this.stats.myTasks = 0;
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
        // Refresh user permissions when organization changes
        this.checkUserPermissions();
      },
      error: (error: any) => {
        console.error('Error loading organization:', error);
      }
    });
  }

  getTasksByStatus(status: string): Task[] {
    return this.tasks.filter(task => task.status === status);
  }

  getMyTasksByStatus(status: string): Task[] {
    // Get current user ID from auth service
    const currentUser = this.authService.getCurrentUser();
    
    if (!currentUser) {
      return [];
    }

    return this.tasks.filter(task => 
      task.status === status && 
      task.assigned_to?.some(assignee => assignee._id === currentUser._id)
    );
  }

  getMyOverdueTasks(): number {
    // Get current user ID from auth service
    const currentUser = this.authService.getCurrentUser();
    
    if (!currentUser) {
      return 0;
    }

    const today = new Date();
    return this.tasks.filter(task => 
      task.assigned_to?.some(assignee => assignee._id === currentUser._id) &&
      task.due_date && 
      new Date(task.due_date) < today && 
      task.status !== 'done'
    ).length;
  }

  getPriorityClass(priority: string): string {
    return `priority-${priority}`;
  }

  getStatusClass(status: string): string {
    return `status-${status}`;
  }


  getProgressPercentage(project: Project): number {
    // Calculate progress based on completed tasks, same as project detail
    const projectTasks = this.tasks.filter(task => {
      const taskProjectId = typeof task.project_id === 'string' 
        ? task.project_id 
        : task.project_id?._id;
      return String(taskProjectId) === String(project._id);
    });

    if (!projectTasks || projectTasks.length === 0) {
      return 0;
    }

    const completedTasks = projectTasks.filter(task => task.status === 'done').length;
    return Math.round((completedTasks / projectTasks.length) * 100);
  }

  // Modal methods
  openCreateModal(): void {
    this.showCreateModal = true;
    this.resetCreateForm();
  }

  closeCreateModal(): void {
    this.showCreateModal = false;
    this.resetCreateForm();
  }

  resetCreateForm(): void {
    this.createProjectForm = {
      name: '',
      description: '',
      client: '',
      start_date: '',
      end_date: ''
    };
  }

  createProject(): void {
    if (!this.createProjectForm.name.trim()) {
      return;
    }

    this.createProjectLoading = true;
    
    const projectData = {
      name: this.createProjectForm.name.trim(),
      description: this.createProjectForm.description.trim() || '',
      client: this.createProjectForm.client.trim() || '',
      start_date: this.createProjectForm.start_date,
      end_date: this.createProjectForm.end_date
    };

    this.projectService.createProject(projectData).subscribe({
      next: (response) => {
        this.projects.unshift(response.data.project);
        this.calculateStats(); // Recalculate stats after adding new project
        this.closeCreateModal();
        this.createProjectLoading = false;
      },
      error: (error) => {
        console.error('Error creating project:', error);
        this.createProjectLoading = false;
        // You can add error handling here
      }
    });
  }

  // Modal-create-project output handler
  onProjectCreated(project: Project): void {
    this.projects.unshift(project);
    this.calculateStats();
  }

  // Check if user has organizations
  checkUserOrganizations(): void {
    this.currentUser$.subscribe(user => {
      if (user) {
        this.hasNoOrganizations = !user.organizations || user.organizations.length === 0;
        if (this.hasNoOrganizations) {
          this.loadPendingInvitations();
        }
      }
    });
  }

  // Load pending invitations for users without organizations
  loadPendingInvitations(): void {
    this.currentUser$.subscribe(user => {
      if (user && user.email) {
        console.log('Loading invitations for email:', user.email);
        this.organizationService.getInvitationsByEmail(user.email).subscribe({
          next: (response) => {
            console.log('Invitations response:', response);
            // Show all invitations (no expiration filtering)
            this.pendingInvitations = response.data.invitations;
            console.log('Filtered pending invitations:', this.pendingInvitations);
          },
          error: (error) => {
            console.error('Error loading invitations:', error);
          }
        });
      } else {
        console.log('No user or email found:', user);
      }
    });
  }

  // Check user permissions in current organization
  checkUserPermissions(): void {
    this.canInviteToOrganization = this.organizationService.canInviteToOrganization();
    this.canCreateProject = this.organizationService.canCreateProject();
    this.canCreateTask = this.organizationService.canCreateTask();
    this.canManageOrganization = this.organizationService.canManageOrganization();
  }

  // Open invite modal
  openInviteModal(): void {
    this.showInviteModal = true;
    this.resetInviteForm();
  }

  // Close invite modal
  closeInviteModal(): void {
    this.showInviteModal = false;
    this.resetInviteForm();
  }

  // Modal-invite-users output handler
  onInvited(email: string): void {
    // Optionally show a toast; for now just close
    this.closeInviteModal();
  }

  // Reset invite form
  resetInviteForm(): void {
    this.inviteForm = {
      email: ''
    };
    this.inviteError = null;
  }

  // Send invitation
  sendInvitation(): void {
    if (!this.inviteForm.email.trim()) {
      return;
    }

    this.inviteLoading = true;
    this.inviteError = null;

    const invitationData: CreateInvitationRequest = {
      email: this.inviteForm.email.trim(),
      role: 'employee' // Default to employee role
    };

    this.organizationService.createInvitation(invitationData).subscribe({
      next: (response) => {
        this.inviteLoading = false;
        
        if (response.success) {
          this.closeInviteModal();
          // Show success message
          console.log('Invitation sent successfully!');
          // You can add a toast service here
        } else {
          // Handle error messages from successful response
          this.inviteError = response.message || 'Failed to send invitation. Please try again.';
        }
      },
      error: (error) => {
        this.inviteLoading = false;
        console.error('Error sending invitation:', error);
        
        // Handle network or other errors
        this.inviteError = 'Failed to send invitation. Please try again.';
      }
    });
  }

  // Accept invitation
  acceptInvitation(invitationId: string): void {
    this.organizationService.acceptInvitation(invitationId).subscribe({
      next: (response) => {
        console.log('Invitation accepted successfully!');
        
        // Mark notification as read
        this.markNotificationAsRead(invitationId);
        
        // Refresh user data to get updated organizations
        this.authService.refreshUserData().subscribe({
          next: (updatedUser) => {
            // Reload invitations
            this.loadPendingInvitations();
            
            // Update hasNoOrganizations flag
            this.checkUserOrganizations();
            
            // If user now has organizations, reload dashboard data
            if (updatedUser.organizations && updatedUser.organizations.length > 0) {
              this.loadDashboardData();
            }
            
            console.log('User data refreshed after accepting invitation');
          },
          error: (error) => {
            console.error('Error refreshing user data:', error);
            // Fallback: reload invitations and check organizations
            this.loadPendingInvitations();
            this.checkUserOrganizations();
            const currentUser = this.authService.getCurrentUser();
            if (currentUser && currentUser.organizations && currentUser.organizations.length > 0) {
              this.loadDashboardData();
            }
          }
        });
      },
      error: (error) => {
        console.error('Error accepting invitation:', error);
      }
    });
  }

  // Decline invitation
  declineInvitation(invitationId: string): void {
    this.organizationService.declineInvitation(invitationId).subscribe({
      next: (response) => {
        console.log('Invitation declined');
        
        // Mark notification as read
        this.markNotificationAsRead(invitationId);
        
        // Reload invitations
        this.loadPendingInvitations();
      },
      error: (error) => {
        console.error('Error declining invitation:', error);
      }
    });
  }

  // Mark notification as read
  markNotificationAsRead(invitationId: string): void {
    // Find the notification related to this invitation
    this.notificationService.getNotifications().subscribe({
      next: (response) => {
        if (response.success && response.data.notifications) {
          const invitationNotification = response.data.notifications.find((notif: any) => 
            notif.related_entity?.type === 'organization_invitation' && 
            notif.related_entity?.id === invitationId
          );
          
          if (invitationNotification) {
            this.notificationService.markAsRead(invitationNotification._id).subscribe({
              next: () => {
                console.log('Notification marked as read');
              },
              error: (error: any) => {
                console.error('Error marking notification as read:', error);
              }
            });
          }
        }
      },
      error: (error: any) => {
        console.error('Error fetching notifications:', error);
      }
    });
  }

  // Format date for display
  formatDate(date: string | Date): string {
    if (!date) return 'Unknown';
    
    const dateObj = new Date(date);
    if (isNaN(dateObj.getTime())) return 'Invalid date';
    
    return dateObj.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }

  // Load organization members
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

  // Load teams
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

  // Task creation modal methods
  openCreateTaskModal(): void {
    this.showCreateTaskModal = true;
    this.resetCreateTaskForm();
  }

  closeCreateTaskModal(): void {
    this.showCreateTaskModal = false;
    this.resetCreateTaskForm();
  }

  resetCreateTaskForm(): void {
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

  // Load tasks only
  loadTasks(): void {
    this.taskService.getTasks({ limit: 20 }).subscribe({
      next: (response) => {
        this.tasks = response.data.tasks;
        this.recentTasks = response.data.tasks; // Use the same tasks for recent tasks
        this.calculateStats();
      },
      error: (error) => {
        console.error('Error loading tasks:', error);
      }
    });
  }

  // Modal-create-task output handler
  onTaskCreated(task: Task): void {
    // Reload tasks from server to get the latest data including proper display_number
    this.loadTasks();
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
          const userId = typeof member.user_id === 'string' ? member.user_id : member.user_id._id;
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
    this.createTaskForm.assigned_to = [...this.selectedUsers];
  }

  getUserDisplayName(user: any): string {
    if (!user) return '';
    return `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.username || user.email;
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

  // Organization creation modal methods
  openCreateOrganizationModal(): void {
    this.showCreateOrganizationModal = true;
  }

  closeCreateOrganizationModal(): void {
    this.showCreateOrganizationModal = false;
  }

  onOrganizationCreated(organization: any): void {
    console.log('Organization created:', organization);
    // Refresh user data to get updated organizations
    this.authService.refreshUserData().subscribe({
      next: (updatedUser) => {
        // Update the hasNoOrganizations flag
        this.checkUserOrganizations();
        
        // If user now has organizations, reload dashboard data
        if (updatedUser.organizations && updatedUser.organizations.length > 0) {
          this.loadDashboardData();
          this.loadOrganization();
          this.loadOrganizationMembers();
          this.loadTeams();
          this.checkUserPermissions();
        }
        
        console.log('Dashboard refreshed after organization creation');
      },
      error: (error) => {
        console.error('Error refreshing user data after organization creation:', error);
        // Fallback: reload the page
        window.location.reload();
      }
    });
  }

  handleOrganizationChange(eventDetail: any): void {
    console.log('Handling organization change:', eventDetail);
    const { organizationId, user } = eventDetail;
    
    // Update the hasNoOrganizations flag
    this.checkUserOrganizations();
    
    // Reload all dashboard data for the new organization
    this.loadDashboardData();
    
    // Force refresh organization data to get latest info
    this.organizationService.refreshCurrentOrganization().subscribe({
      next: (response: any) => {
        this.organization = response.data.organization;
        // Update available task types from organization
        if (this.organization?.task_types && this.organization.task_types.length > 0) {
          this.availableTaskTypes = this.organization.task_types;
        }
        // Refresh user permissions when organization changes
        this.checkUserPermissions();
        console.log('Organization data refreshed after switch');
      },
      error: (error: any) => {
        console.error('Error refreshing organization data:', error);
        // Fallback to regular load
        this.loadOrganization();
      }
    });
    
    this.loadOrganizationMembers();
    this.loadTeams();
    
    console.log('Dashboard refreshed after organization switch');
  }

  // Navigation methods for "View All" buttons
  viewAllTasks(): void {
    this.router.navigate(['/dashboard/tasks']);
  }

  viewAllProjects(): void {
    this.router.navigate(['/dashboard/projects']);
  }

  viewTaskAnalytics(): void {
    this.router.navigate(['/dashboard/tasks/priority-chart']);
  }

  // Navigation methods for individual items
  viewTask(taskId: string): void {
    this.router.navigate(['/task', taskId]);
  }

  viewProject(projectId: string): void {
    this.router.navigate(['/project', projectId]);
  }

  ngOnDestroy(): void {
    // Clean up is handled by Angular's subscription management
  }
}
