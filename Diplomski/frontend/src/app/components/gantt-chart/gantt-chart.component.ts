import { Component, OnInit, Input } from '@angular/core';
import { Router } from '@angular/router';
import { TaskService } from '../../services/task.service';
import { ProjectService } from '../../services/project.service';
import { OrganizationService } from '../../services/organization.service';
import { Task } from '../../models/task.model';
import { Project } from '../../models/project.model';
import { Organization } from '../../models/organization.model';

@Component({
  selector: 'app-gantt-chart',
  templateUrl: './gantt-chart.component.html',
  styleUrls: ['./gantt-chart.component.css']
})
export class GanttChartComponent implements OnInit {
  @Input() tasks: Task[] = [];
  @Input() projects: Project[] = [];
  organization: Organization | null = null;
  selectedProjectId: string | null = null;

  // Modal state
  showCreateModal = false;

  constructor(
    private taskService: TaskService,
    private projectService: ProjectService,
    private organizationService: OrganizationService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadOrganization();
    // Only load tasks and projects if they weren't provided as inputs
    if (this.tasks.length === 0) {
      this.loadTasks();
    }
    if (this.projects.length === 0) {
      this.loadProjects();
    }
  }

  loadOrganization(): void {
    this.organizationService.getCurrentOrganization().subscribe({
      next: (response: any) => {
        this.organization = response.data.organization;
      },
      error: (error: any) => {
        console.error('Error loading organization:', error);
      }
    });
  }

  loadTasks(): void {
    this.taskService.getTasks().subscribe({
      next: (response) => {
        if (response.success) {
          this.tasks = response.data.tasks;
        }
      },
      error: (error) => {
        console.error('Error loading tasks:', error);
      }
    });
  }

  loadProjects(): void {
    this.projectService.getProjects().subscribe({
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

  onProjectFilterChange(projectId: string): void {
    this.selectedProjectId = projectId === 'all' ? null : projectId;
  }

  onTaskClick(task: Task): void {
    // Navigate to task detail page
    this.router.navigate(['/task', task._id]);
  }

  openCreateModal(): void {
    this.showCreateModal = true;
  }

  closeCreateModal(): void {
    this.showCreateModal = false;
  }

  onTaskCreated(task: Task): void {
    // Reload tasks from server to get the latest data including proper display_number
    this.loadTasks();
  }
}
