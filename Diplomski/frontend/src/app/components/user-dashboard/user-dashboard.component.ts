import { Component, OnInit } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { AuthService, User } from '../../services/auth.service';
import { TaskService } from '../../services/task.service';
import { ProjectService } from '../../services/project.service';
import { Task } from '../../models/task.model';
import { Project } from '../../models/project.model';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-user-dashboard',
  templateUrl: './user-dashboard.component.html',
  styleUrls: ['./user-dashboard.component.css']
})
export class UserDashboardComponent implements OnInit {
  currentUser$ = this.authService.currentUser$;
  activeTab: string = 'overview';
  
  // Data for Gantt chart
  tasks: Task[] = [];
  projects: Project[] = [];

  constructor(
    private authService: AuthService,
    private router: Router,
    private taskService: TaskService,
    private projectService: ProjectService
  ) { }

  ngOnInit(): void {
    // Load data for Gantt chart
    this.loadTasks();
    this.loadProjects();
    
    // Listen to route changes to determine active tab
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event) => {
        const navEvent = event as NavigationEnd;
        this.setActiveTabFromRoute(navEvent.url);
      });

    // Set initial tab based on current route
    this.setActiveTabFromRoute(this.router.url);
  }

  setActiveTabFromRoute(url: string): void {
    if (url.includes('/projects')) {
      this.activeTab = 'projects';
    } else if (url.includes('/tasks/priority-chart')) {
      this.activeTab = 'tasks-priority-chart';
    } else if (url.includes('/tasks/timeline')) {
      this.activeTab = 'tasks-timeline';
    } else if (url.includes('/tasks/table')) {
      this.activeTab = 'tasks-table';
    } else if (url.includes('/tasks')) {
      this.activeTab = 'tasks-table'; // Default to table view
    } else if (url.includes('/teams')) {
      this.activeTab = 'teams';
    }
    else {
      this.activeTab = 'overview';
    }
  }

  setActiveTab(tab: string): void {
    this.activeTab = tab;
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
}
