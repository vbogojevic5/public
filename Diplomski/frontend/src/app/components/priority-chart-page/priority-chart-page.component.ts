import { Component, OnInit } from '@angular/core';
import { TaskService } from '../../services/task.service';
import { ProjectService } from '../../services/project.service';
import { Task } from '../../models/task.model';

@Component({
  selector: 'app-priority-chart-page',
  templateUrl: './priority-chart-page.component.html',
  styleUrls: ['./priority-chart-page.component.css']
})
export class PriorityChartPageComponent implements OnInit {
  tasks: Task[] = [];
  projects: any[] = [];
  loading = false;
  error: string | null = null;

  constructor(
    private taskService: TaskService,
    private projectService: ProjectService
  ) {}

  ngOnInit(): void {
    this.loadTasks();
    this.loadProjects();
  }

  loadTasks(): void {
    this.loading = true;
    this.error = null;

    this.taskService.getTasks({ limit: 100 }).subscribe({
      next: (response: any) => {
        if (response.success) {
          this.tasks = response.data.tasks || [];
        } else {
          this.error = response.message || 'Failed to load tasks';
        }
        this.loading = false;
      },
      error: (error: any) => {
        console.error('Error loading tasks:', error);
        this.error = 'Failed to load tasks. Please try again.';
        this.loading = false;
      }
    });
  }

  loadProjects(): void {
    this.projectService.getProjects().subscribe({
      next: (response: any) => {
        if (response.success) {
          this.projects = response.data.projects;
        }
      },
      error: (error: any) => {
        console.error('Error loading projects:', error);
      }
    });
  }

  refreshData(): void {
    this.loadTasks();
    this.loadProjects();
  }
}
