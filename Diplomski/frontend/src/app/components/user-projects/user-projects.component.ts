import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ProjectService } from '../../services/project.service';
import { TaskService } from '../../services/task.service';
import { Project } from '../../models/project.model';
import { Task } from '../../models/task.model';

@Component({
  selector: 'app-user-projects',
  templateUrl: './user-projects.component.html',
  styleUrls: ['./user-projects.component.css']
})
export class UserProjectsComponent implements OnInit {
  projects: Project[] = [];
  projectTasks: { [projectId: string]: Task[] } = {};
  loading = true;
  error: string | null = null;
  
  // Modal state
  showCreateModal = false;
  createProjectLoading = false;
  
  // Create project form data
  createProjectForm = {
    name: '',
    description: '',
    client: '',
    start_date: '',
    end_date: ''
  };

  constructor(
    private projectService: ProjectService,
    private taskService: TaskService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.loadProjects();
  }

  loadProjects(): void {
    this.loading = true;
    this.error = null;

    this.projectService.getProjects({ limit: 50 }).subscribe({
      next: (response) => {
        this.projects = response.data.projects;
        this.loadTasksForProjects();
        this.loading = false;
      },
      error: (error) => {
        this.error = 'Failed to load projects';
        this.loading = false;
        console.error('Projects error:', error);
      }
    });
  }

  loadTasksForProjects(): void {
    this.projects.forEach(project => {
      this.taskService.getTasks({ 
        project_id: project._id,
        limit: 1000 
      }).subscribe({
        next: (response) => {
          if (response.success) {
            this.projectTasks[project._id] = response.data.tasks;
          }
        },
        error: (error) => {
          console.error(`Error loading tasks for project ${project._id}:`, error);
        }
      });
    });
  }


  getStatusClass(status: string): string {
    return `status-${status}`;
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('en-GB');
  }

  getProgressPercentage(project: Project): number {
    const tasks = this.projectTasks[project._id];
    if (!tasks || tasks.length === 0) {
      return 0;
    }

    const completedTasks = tasks.filter(task => task.status === 'done').length;
    return Math.round((completedTasks / tasks.length) * 100);
  }

  getTruncatedDescription(description: string | undefined): string {
    if (!description) return 'No description provided';
    
    if (description.length <= 100) {
      return description;
    }
    
    return description.substring(0, 100) + '...';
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

  onProjectCreated(project: Project): void {
    this.projects.unshift(project);
  }

  viewProject(project: Project): void {
    this.router.navigate(['/project', project._id]);
  }
}
