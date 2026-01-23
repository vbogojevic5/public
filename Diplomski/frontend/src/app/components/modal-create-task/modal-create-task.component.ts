import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TaskService } from '../../services/task.service';
import { Task, TaskCreateRequest } from '../../models/task.model';
import { ProjectService } from '../../services/project.service';
import { OrganizationService } from '../../services/organization.service';
import { TeamService, Team, OrganizationMember } from '../../services/team.service';

@Component({
  selector: 'app-modal-create-task',
  templateUrl: './modal-create-task.component.html',
  styleUrls: ['./modal-create-task.component.css']
})
export class ModalCreateTaskComponent implements OnInit {
  @Input() show = false;
  @Output() closed = new EventEmitter<void>();
  @Output() created = new EventEmitter<Task>();

  // Data sources
  availableTaskTypes: string[] = ['task', 'bug', 'feature', 'improvement', 'epic'];
  availablePriorities = [
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' },
    { value: 'urgent', label: 'Urgent' }
  ];
  projects: any[] = [];
  teams: Team[] = [];
  organizationMembers: OrganizationMember[] = [];

  // Form state
  createTaskLoading = false;
  createTaskError: string | null = null;
  createTaskForm = {
    title: '',
    description: '',
    assigned_to: [] as string[],
    start_date: '',
    due_date: '',
    project_id: '',
    priority: 'medium' as 'low' | 'medium' | 'high' | 'urgent',
    type: 'task' as any
  };


  // Date picker properties
  minDueDate = '';
  maxDueDate = '';

  // Dropdowns
  showAssignDropdown = false;
  showProjectDropdown = false;
  showTypeDropdown = false;
  showPriorityDropdown = false;
  assignSearchTerm = '';
  assignDropdownClicked = false;
  selectedTeams: string[] = [];
  selectedUsers: string[] = [];
  filteredTeams: Team[] = [];
  filteredUsers: OrganizationMember[] = [];
  selectedProjectName = 'General Task';
  selectedTypeName = 'Task';
  selectedPriorityName = 'Medium';

  constructor(
    private taskService: TaskService,
    private projectService: ProjectService,
    private organizationService: OrganizationService,
    private teamService: TeamService
  ) {}

  ngOnInit(): void {
    this.loadOrganization();
    this.loadProjects();
    this.loadTeams();
    this.loadOrganizationMembers();
  }

  // Data loading
  loadOrganization(): void {
    this.organizationService.getCurrentOrganization().subscribe({
      next: (response: any) => {
        const org = response.data.organization;
        if (org?.task_types?.length) {
          this.availableTaskTypes = org.task_types;
        }
      },
      error: () => {}
    });
  }

  loadProjects(): void {
    this.projectService.getProjects({ limit: 100 }).subscribe({
      next: (res: any) => {
        if (res.success) this.projects = res.data.projects;
      },
      error: () => {}
    });
  }

  loadTeams(): void {
    this.teamService.getTeams().subscribe({
      next: (res: any) => {
        if (res.success) {
          this.teams = res.data.teams;
          this.filteredTeams = [...this.teams];
        }
      },
      error: () => {}
    });
  }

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

  // Public API
  open(): void {
    this.show = true;
    this.resetForm();
  }

  close(): void {
    this.show = false;
    this.resetForm();
    this.closed.emit();
  }

  // Create
  submit(): void {
    if (!this.createTaskForm.title.trim()) return;

    this.createTaskLoading = true;
    this.createTaskError = null;

    const allAssignedUsers = this.getAllAssignedUsers();

    const taskData: TaskCreateRequest = {
      title: this.createTaskForm.title.trim(),
      description: this.createTaskForm.description.trim() || undefined,
      project_id: this.createTaskForm.project_id || undefined,
      assigned_to: allAssignedUsers.length > 0 ? allAssignedUsers : undefined,
      priority: this.createTaskForm.priority,
      type: this.createTaskForm.type,
      start_date: this.createTaskForm.start_date || undefined,
      due_date: this.createTaskForm.due_date || undefined
    };

    this.taskService.createTask(taskData).subscribe({
      next: (response: any) => {
        this.createTaskLoading = false;
        if (response.success) {
          this.created.emit(response.data.task);
          this.close();
        } else {
          this.createTaskError = response.message || 'Failed to create task. Please try again.';
        }
      },
      error: () => {
        this.createTaskLoading = false;
        this.createTaskError = 'Failed to create task. Please try again.';
      }
    });
  }

  // Helpers
  resetForm(): void {
    this.createTaskForm = {
      title: '',
      description: '',
      assigned_to: [],
      start_date: '',
      due_date: '',
      project_id: '',
      priority: 'medium',
      type: 'task'
    } as any;
    this.selectedTeams = [];
    this.selectedUsers = [];
    this.assignSearchTerm = '';
    this.assignDropdownClicked = false;
    this.selectedProjectName = 'General Task';
    this.selectedTypeName = 'Task';
    this.selectedPriorityName = 'Medium';
    this.createTaskError = null;
    this.showAssignDropdown = false;
    this.showProjectDropdown = false;
    this.showTypeDropdown = false;
    this.showPriorityDropdown = false;
    
    // Reset date picker properties
    this.minDueDate = '';
    this.maxDueDate = '';
  }

  getAllAssignedUsers(): string[] {
    const all: string[] = [...this.selectedUsers];
    this.selectedTeams.forEach(teamId => {
      const team = this.teams.find(t => t._id === teamId);
      if (team) {
        team.members.forEach(member => {
          const userId = typeof member.user_id === 'string' ? member.user_id : (member.user_id as any)._id || (member.user_id as any).$oid;
          if (userId && !all.includes(userId)) all.push(userId);
        });
      }
    });
    return all;
  }

  // Dropdown behavior
  toggleAssignDropdown(): void {
    this.showAssignDropdown = !this.showAssignDropdown;
    if (this.showAssignDropdown) {
      this.assignSearchTerm = '';
      this.filteredUsers = [...this.organizationMembers];
      this.filteredTeams = [...this.teams];
    }
  }

  onAssignSearchChange(): void {
    const searchTerm = this.assignSearchTerm.toLowerCase();
    this.filteredUsers = this.organizationMembers.filter(member =>
      `${member.first_name} ${member.last_name}`.toLowerCase().includes(searchTerm) ||
      member.email.toLowerCase().includes(searchTerm)
    );
    this.filteredTeams = this.teams.filter(team => team.name.toLowerCase().includes(searchTerm));
  }

  onAssignSearchFocus(): void {
    // Reset the dropdown clicked flag when focusing on search
    this.assignDropdownClicked = false;
  }

  onAssignSearchBlur(): void {
    // Use a longer timeout to allow for clicks on dropdown items
    setTimeout(() => { 
      // Only close if no click happened on dropdown content
      if (!this.assignDropdownClicked) {
        this.showAssignDropdown = false; 
      }
      this.assignDropdownClicked = false;
    }, 500);
  }

  onAssignDropdownClick(): void {
    this.assignDropdownClicked = true;
    // Prevent the blur event from closing the dropdown
    setTimeout(() => {
      this.assignDropdownClicked = false;
    }, 100);
  }

  onTeamSelectionChange(team: Team, event: Event): void {
    const target = event.target as HTMLInputElement;
    if (target.checked) {
      if (!this.selectedTeams.includes(team._id)) {
        this.selectedTeams.push(team._id);
        // Auto-select all team members
        this.selectTeamMembers(team);
      }
    } else {
      this.selectedTeams = this.selectedTeams.filter(id => id !== team._id);
      // Auto-deselect all team members
      this.deselectTeamMembers(team);
    }
  }

  onUserSelectionChange(user: OrganizationMember, event: Event): void {
    const target = event.target as HTMLInputElement;
    if (target.checked) {
      if (!this.selectedUsers.includes(user._id)) this.selectedUsers.push(user._id);
    } else {
      this.selectedUsers = this.selectedUsers.filter(id => id !== user._id);
    }
  }

  // Helper methods for team member selection
  selectTeamMembers(team: Team): void {
    team.members.forEach(member => {
      const userId = typeof member.user_id === 'string' ? member.user_id : (member.user_id as any)._id || (member.user_id as any).$oid;
      if (userId && !this.selectedUsers.includes(userId)) {
        this.selectedUsers.push(userId);
      }
    });
  }

  deselectTeamMembers(team: Team): void {
    team.members.forEach(member => {
      const userId = typeof member.user_id === 'string' ? member.user_id : (member.user_id as any)._id || (member.user_id as any).$oid;
      if (userId) {
        this.selectedUsers = this.selectedUsers.filter(id => id !== userId);
      }
    });
  }

  isTeamSelected(teamId: string): boolean { return this.selectedTeams.includes(teamId); }
  isUserSelected(userId: string): boolean { return this.selectedUsers.includes(userId); }

  // Custom dropdowns
  toggleProjectDropdown(): void {
    this.showProjectDropdown = !this.showProjectDropdown;
    this.showTypeDropdown = false;
    this.showPriorityDropdown = false;
  }
  toggleTypeDropdown(): void {
    this.showTypeDropdown = !this.showTypeDropdown;
    this.showProjectDropdown = false;
    this.showPriorityDropdown = false;
  }
  togglePriorityDropdown(): void {
    this.showPriorityDropdown = !this.showPriorityDropdown;
    this.showProjectDropdown = false;
    this.showTypeDropdown = false;
  }
  onProjectDropdownBlur(): void { setTimeout(() => { this.showProjectDropdown = false; }, 200); }
  onTypeDropdownBlur(): void { setTimeout(() => { this.showTypeDropdown = false; }, 200); }
  onPriorityDropdownBlur(): void { setTimeout(() => { this.showPriorityDropdown = false; }, 200); }

  selectProject(projectId: string, projectName: string): void {
    this.createTaskForm.project_id = projectId;
    this.selectedProjectName = projectName;
    this.showProjectDropdown = false;
  }
  selectType(typeValue: string, typeName: string): void {
    this.createTaskForm.type = typeValue as any;
    this.selectedTypeName = typeName;
    this.showTypeDropdown = false;
  }
  selectPriority(priorityValue: string, priorityName: string): void {
    this.createTaskForm.priority = priorityValue as 'low' | 'medium' | 'high' | 'urgent';
    this.selectedPriorityName = priorityName;
    this.showPriorityDropdown = false;
  }

  // Date picker methods
  onStartDateChange(): void {
    if (this.createTaskForm.start_date) {
      // Set minimum due date to start date
      this.minDueDate = this.createTaskForm.start_date;
      
      // If due date is before start date, clear it
      if (this.createTaskForm.due_date && this.createTaskForm.due_date < this.createTaskForm.start_date) {
        this.createTaskForm.due_date = '';
      }
    } else {
      // Reset minimum due date if start date is cleared
      this.minDueDate = '';
    }
  }

  onDueDateChange(): void {
    // Validate that due date is not before start date
    if (this.createTaskForm.start_date && this.createTaskForm.due_date) {
      if (this.createTaskForm.due_date < this.createTaskForm.start_date) {
        this.createTaskError = 'Due date must be after or equal to start date.';
        return;
      }
    }
    
    // Clear any date-related errors
    if (this.createTaskError && this.createTaskError.includes('date')) {
      this.createTaskError = null;
    }
  }

  getTodayDate(): string {
    return new Date().toISOString().split('T')[0];
  }
}


