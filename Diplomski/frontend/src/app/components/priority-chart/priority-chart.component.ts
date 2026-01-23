import { Component, Input, OnInit, OnChanges, SimpleChanges, ViewChild, ElementRef, AfterViewInit, OnDestroy } from '@angular/core';
import { Task } from '../../models/task.model';
import { Project } from '../../models/project.model';
import { Chart, ChartConfiguration, ChartData, ChartOptions, registerables } from 'chart.js';
import { TeamService } from '../../services/team.service';
import { OrganizationService } from '../../services/organization.service';

// Register all Chart.js components
Chart.register(...registerables);

interface PriorityData {
  priority: string;
  count: number;
  color: string;
  percentage: number;
}

interface TypeData {
  type: string;
  count: number;
  percentage: number;
}

interface StatusData {
  status: string;
  count: number;
  color: string;
  percentage: number;
}

interface MixedStat {
  name: string;
  value: string;
  percentage: number;
  color: string;
}

@Component({
  selector: 'app-priority-chart',
  templateUrl: './priority-chart.component.html',
  styleUrls: ['./priority-chart.component.css']
})
export class PriorityChartComponent implements OnInit, OnChanges, AfterViewInit, OnDestroy {
  @Input() tasks: Task[] = [];
  @Input() projects: Project[] = [];
  @Input() title: string = 'Task Priority Distribution';
  @Input() showTypes: boolean = true;
  @Input() showFilters: boolean = true;
  @ViewChild('priorityChart', { static: false }) priorityChartRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('statusChart', { static: false }) statusChartRef!: ElementRef<HTMLCanvasElement>;
  
  priorityData: PriorityData[] = [];
  typeData: TypeData[] = [];
  statusData: StatusData[] = [];
  mixedStats: MixedStat[] = [];
  maxPriorityCount: number = 0;
  totalTasks: number = 0;
  priorityChart: Chart | null = null;
  statusChart: Chart | null = null;

  // Filter properties
  selectedProjectId: string | null = null;
  selectedUsers: string[] = [];
  showProjectDropdown = false;
  showUserDropdown = false;
  assignSearchTerm = '';
  assignDropdownClicked = false;
  filteredTasks: Task[] = [];
  organizationMembers: any[] = [];
  filteredUsers: any[] = [];
  organizationTaskTypes: string[] = [];
  private resizeTimeout: any;
  private resizeObserver: ResizeObserver | null = null;
  private mutationObserver: MutationObserver | null = null;

  constructor(
    private teamService: TeamService,
    private organizationService: OrganizationService
  ) {
    // Bind resize handler to maintain context
    this.onWindowResize = this.onWindowResize.bind(this);
  }

  ngOnInit(): void {
    this.calculateData();
    this.loadOrganizationMembers();
    this.loadOrganizationTaskTypes();
  }

  ngAfterViewInit(): void {
    // Delay chart creation to ensure view is fully initialized
    setTimeout(() => {
      if (this.priorityData.length > 0 && this.priorityChartRef?.nativeElement) {
        this.createChart();
      }
      if (this.statusData.length > 0 && this.statusChartRef?.nativeElement) {
        this.createStatusChart();
      }
      
      // Set up ResizeObserver for better resize detection
      this.setupResizeObserver();
      
      // Set up MutationObserver as additional safety net
      this.setupMutationObserver();
    }, 200);
    
    // Add window resize listener for responsive charts
    window.addEventListener('resize', this.onWindowResize);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['tasks']) {
      this.calculateData();
      if (this.priorityChart) {
        this.updateChart();
      } else if (this.priorityData.length > 0 && this.priorityChartRef?.nativeElement) {
        // Delay chart creation to ensure view is ready
        setTimeout(() => {
          this.createChart();
        }, 100);
      }
      if (this.statusChart) {
        this.updateStatusChart();
      } else if (this.statusData.length > 0 && this.statusChartRef?.nativeElement) {
        // Delay chart creation to ensure view is ready
        setTimeout(() => {
          this.createStatusChart();
        }, 100);
      }
    }
  }

  calculateData(): void {
    // Apply filters first
    this.applyFilters();
    
    this.totalTasks = this.filteredTasks.length;
    
    if (this.totalTasks === 0) {
      this.priorityData = [];
      this.typeData = [];
      this.maxPriorityCount = 0;
      return;
    }

    // Calculate priority data
    const priorityCounts = this.filteredTasks.reduce((acc, task) => {
      acc[task.priority] = (acc[task.priority] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    this.priorityData = [
      { priority: 'low', count: priorityCounts['low'] || 0, color: '#10B981', percentage: 0 },
      { priority: 'medium', count: priorityCounts['medium'] || 0, color: '#F59E0B', percentage: 0 },
      { priority: 'high', count: priorityCounts['high'] || 0, color: '#EF4444', percentage: 0 },
      { priority: 'urgent', count: priorityCounts['urgent'] || 0, color: '#DC2626', percentage: 0 }
    ];

    // Calculate percentages and find max count
    this.maxPriorityCount = Math.max(...this.priorityData.map(p => p.count));
    this.priorityData.forEach(item => {
      item.percentage = this.totalTasks > 0 ? Math.round((item.count / this.totalTasks) * 100) : 0;
    });

    // Calculate status data - always show all statuses
    const statusCounts = this.filteredTasks.reduce((acc, task) => {
      acc[task.status] = (acc[task.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Always include all statuses, even with 0 count
    const statusOrder = ['todo', 'in-progress', 'review', 'done', 'blocked'];
    this.statusData = statusOrder.map(status => ({
      status: this.capitalizeFirstLetter(status.replace('-', ' ')),
      count: statusCounts[status] || 0,
      color: this.getStatusColor(status),
      percentage: this.totalTasks > 0 ? Math.round(((statusCounts[status] || 0) / this.totalTasks) * 100) : 0
    }));

    // Calculate type data if enabled - always show all types from organization
    if (this.showTypes) {
      // Count types from all tasks (not just filtered ones) for accurate percentages
      const typeCounts = this.tasks.reduce((acc, task) => {
        acc[task.type] = (acc[task.type] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      // Use organization task types if available, otherwise fallback to types from tasks
      const allTypes = this.organizationTaskTypes.length > 0 
        ? this.organizationTaskTypes 
        : Array.from(new Set(this.tasks.map(task => task.type)));

      // Always include all types, even with 0 count
      // Handle case sensitivity by creating a case-insensitive lookup
      const typeCountsLower = Object.keys(typeCounts).reduce((acc, key) => {
        acc[key.toLowerCase()] = typeCounts[key];
        return acc;
      }, {} as Record<string, number>);

      this.typeData = allTypes.map(type => {
        const lowerType = type.toLowerCase();
        const count = typeCountsLower[lowerType] || 0;
        return {
          type: this.capitalizeFirstLetter(type),
          count: count,
          percentage: this.totalTasks > 0 ? Math.round((count / this.totalTasks) * 100) : 0
        };
      }).sort((a, b) => b.count - a.count);
    }
    
    // Calculate mixed statistics
    this.calculateMixedStats();
    
    // Update charts after data calculation
    this.updateCharts();
  }

  updateCharts(): void {
    // Update priority chart
    if (this.priorityChart) {
      this.updateChart();
    } else if (this.priorityData.length > 0 && this.priorityChartRef?.nativeElement) {
      setTimeout(() => {
        this.createChart();
      }, 100);
    }
    
    // Update status chart
    if (this.statusChart) {
      this.updateStatusChart();
    } else if (this.statusData.length > 0 && this.statusChartRef?.nativeElement) {
      setTimeout(() => {
        this.createStatusChart();
      }, 100);
    }
  }

  calculateMixedStats(): void {
    const stats: MixedStat[] = [];
    
    // 1. % of users in organization that are currently assigned on any task
    const assignedUsers = new Set<string>();
    this.filteredTasks.forEach(task => {
      task.assigned_to.forEach(user => {
        const userId = typeof user === 'string' ? user : user._id;
        assignedUsers.add(userId);
      });
    });
    
    // Use organization members length as the member count
    const organizationMemberCount = this.organizationMembers.length;
    
    const assignedUsersPercentage = organizationMemberCount > 0 
      ? Math.round((assignedUsers.size / organizationMemberCount) * 100) 
      : 0;
    
    stats.push({
      name: 'Users with Tasks',
      value: `${assignedUsers.size}/${organizationMemberCount}`,
      percentage: assignedUsersPercentage,
      color: '#3B82F6'
    });

    // 2. % of users that are assigned on more than 5 tasks
    const userTaskCounts = new Map<string, number>();
    this.filteredTasks.forEach(task => {
      task.assigned_to.forEach(user => {
        const userId = typeof user === 'string' ? user : user._id;
        userTaskCounts.set(userId, (userTaskCounts.get(userId) || 0) + 1);
      });
    });
    const usersWithManyTasks = Array.from(userTaskCounts.values()).filter(count => count > 5).length;
    const usersWithManyTasksPercentage = organizationMemberCount > 0 
      ? Math.round((usersWithManyTasks / organizationMemberCount) * 100) 
      : 0;
    
    stats.push({
      name: 'Users with 5+ Tasks',
      value: `${usersWithManyTasks}/${organizationMemberCount}`,
      percentage: usersWithManyTasksPercentage,
      color: '#F59E0B'
    });

    // 3. % tasks that are late (still not done but due date passed)
    const today = new Date();
    const lateTasks = this.filteredTasks.filter(task => {
      if (task.status === 'done' || !task.due_date) return false;
      const dueDate = new Date(task.due_date);
      return dueDate < today;
    });
    const lateTasksPercentage = this.filteredTasks.length > 0 
      ? Math.round((lateTasks.length / this.filteredTasks.length) * 100) 
      : 0;
    
    stats.push({
      name: 'Overdue Tasks',
      value: `${lateTasks.length}/${this.filteredTasks.length}`,
      percentage: lateTasksPercentage,
      color: '#EF4444'
    });

    // 4. % of tasks completed this week
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    const completedThisWeek = this.filteredTasks.filter(task => {
      if (task.status !== 'done' || !task.completed_at) return false;
      const completedDate = new Date(task.completed_at);
      return completedDate >= oneWeekAgo;
    });
    const completedThisWeekPercentage = this.filteredTasks.length > 0 
      ? Math.round((completedThisWeek.length / this.filteredTasks.length) * 100) 
      : 0;
    
    stats.push({
      name: 'Completed This Week',
      value: `${completedThisWeek.length}/${this.filteredTasks.length}`,
      percentage: completedThisWeekPercentage,
      color: '#10B981'
    });

    // 5. % of high priority tasks
    const highPriorityTasks = this.filteredTasks.filter(task => 
      task.priority === 'high' || task.priority === 'urgent'
    );
    const highPriorityPercentage = this.filteredTasks.length > 0 
      ? Math.round((highPriorityTasks.length / this.filteredTasks.length) * 100) 
      : 0;
    
    stats.push({
      name: 'High Priority Tasks',
      value: `${highPriorityTasks.length}/${this.filteredTasks.length}`,
      percentage: highPriorityPercentage,
      color: '#8B5CF6'
    });

    this.mixedStats = stats;
  }

  getPriorityLabel(priority: string): string {
    const labels: Record<string, string> = {
      'urgent': 'Urgent',
      'high': 'High',
      'medium': 'Medium',
      'low': 'Low'
    };
    return labels[priority] || priority;
  }


  capitalizeFirstLetter(string: string): string {
    return string.charAt(0).toUpperCase() + string.slice(1);
  }

  getTypeColor(type: string): string {
    const colors: Record<string, string> = {
      'Bug': '#DC2626',
      'Feature': '#10B981',
      'Task': '#3B82F6',
      'Improvement': '#8B5CF6',
      'Research': '#F59E0B',
      'Documentation': '#6B7280'
    };
    return colors[type] || '#6B7280';
  }

  getStatusColor(status: string): string {
    const colors: Record<string, string> = {
      'todo': '#6B7280',
      'in-progress': '#3B82F6',
      'review': '#F59E0B',
      'done': '#10B981',
      'blocked': '#EF4444'
    };
    return colors[status] || '#6B7280';
  }

  createChart(): void {
    if (!this.priorityChartRef || this.priorityData.length === 0) {
      return;
    }

    // Destroy existing chart if it exists
    if (this.priorityChart) {
      this.priorityChart.destroy();
      this.priorityChart = null;
    }

    const ctx = this.priorityChartRef.nativeElement.getContext('2d');
    if (!ctx) {
      return;
    }

    const chartConfig: ChartConfiguration = {
      type: 'bar',
      data: {
        labels: this.priorityData.map(item => this.getPriorityLabel(item.priority)),
        datasets: [{
          label: 'Task Count',
          data: this.priorityData.map(item => item.count),
          backgroundColor: this.priorityData.map(item => item.color),
          borderColor: this.priorityData.map(item => item.color),
          borderWidth: 1,
          borderRadius: 4,
          borderSkipped: false,
          barThickness: 40, // Make bars thinner
          maxBarThickness: 50, // Maximum bar thickness
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          title: {
            display: false
          }
        },
        scales: {
          x: {
            display: true,
            grid: {
              display: false
            },
            ticks: {
              color: '#64748B',
              font: {
                size: 12,
                weight: 500
              }
            },
            border: {
              display: true,
              color: '#64748B'
            }
          },
          y: {
            display: true,
            beginAtZero: true,
            grid: {
              color: '#E5E7EB',
              lineWidth: 1
            },
            ticks: {
              color: '#64748B',
              font: {
                size: 12,
                weight: 500
              },
              stepSize: this.maxPriorityCount > 0 ? Math.max(1, Math.ceil(this.maxPriorityCount / 4)) : 1, // Max 5 lines
              callback: function(value: any) {
                return Number.isInteger(value) ? value : '';
              }
            },
            border: {
              display: true,
              color: '#64748B'
            }
          }
        },
        interaction: {
          intersect: false,
          mode: 'index'
        }
      }
    };

    try {
      this.priorityChart = new Chart(ctx, chartConfig);
      // Force initial resize to ensure proper dimensions
      setTimeout(() => {
        if (this.priorityChart) {
          this.priorityChart.resize();
        }
      }, 50);
    } catch (error) {
      console.error('Error creating chart:', error);
    }
  }

  updateChart(): void {
    if (!this.priorityChart) {
      // If chart doesn't exist, create it
      this.createChart();
      return;
    }

    this.priorityChart.data.labels = this.priorityData.map(item => this.getPriorityLabel(item.priority));
    this.priorityChart.data.datasets[0].data = this.priorityData.map(item => item.count);
    this.priorityChart.data.datasets[0].backgroundColor = this.priorityData.map(item => item.color);
    this.priorityChart.data.datasets[0].borderColor = this.priorityData.map(item => item.color);
    
    this.priorityChart.update();
  }

  createStatusChart(): void {
    if (!this.statusChartRef || this.statusData.length === 0) {
      return;
    }

    // Destroy existing chart if it exists
    if (this.statusChart) {
      this.statusChart.destroy();
      this.statusChart = null;
    }

    const ctx = this.statusChartRef.nativeElement.getContext('2d');
    if (!ctx) {
      return;
    }

    const chartConfig: ChartConfiguration = {
      type: 'pie',
      data: {
        labels: this.statusData.map(item => item.status),
        datasets: [{
          data: this.statusData.map(item => item.count),
          backgroundColor: this.statusData.map(item => item.color),
          borderColor: this.statusData.map(item => item.color),
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              padding: 20,
              usePointStyle: true,
              font: {
                size: 12,
                weight: 500
              }
            }
          },
          tooltip: {
            callbacks: {
              label: (context) => {
                const item = this.statusData[context.dataIndex];
                return `${item.status}: ${item.count} (${item.percentage}%)`;
              }
            }
          }
        }
      }
    };

    try {
      this.statusChart = new Chart(ctx, chartConfig);
      // Force initial resize to ensure proper dimensions
      setTimeout(() => {
        if (this.statusChart) {
          this.statusChart.resize();
        }
      }, 50);
    } catch (error) {
      console.error('Error creating status chart:', error);
    }
  }

  updateStatusChart(): void {
    if (!this.statusChart) {
      // If chart doesn't exist, create it
      this.createStatusChart();
      return;
    }

    this.statusChart.data.labels = this.statusData.map(item => item.status);
    this.statusChart.data.datasets[0].data = this.statusData.map(item => item.count);
    this.statusChart.data.datasets[0].backgroundColor = this.statusData.map(item => item.color);
    this.statusChart.data.datasets[0].borderColor = this.statusData.map(item => item.color);
    
    this.statusChart.update();
  }

  ngOnDestroy(): void {
    // Remove window resize listener
    window.removeEventListener('resize', this.onWindowResize);
    
    // Disconnect ResizeObserver
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    
    // Disconnect MutationObserver
    if (this.mutationObserver) {
      this.mutationObserver.disconnect();
      this.mutationObserver = null;
    }
    
    if (this.priorityChart) {
      this.priorityChart.destroy();
      this.priorityChart = null;
    }
    if (this.statusChart) {
      this.statusChart.destroy();
      this.statusChart = null;
    }
  }

  setupResizeObserver(): void {
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver((entries) => {
        // Always trigger resize when any observed element changes
        clearTimeout(this.resizeTimeout);
        this.resizeTimeout = setTimeout(() => {
          this.resizeCharts();
        }, 25); // Very short debounce for better responsiveness
      });

      // Observe chart containers and their parent containers
      if (this.priorityChartRef?.nativeElement) {
        this.resizeObserver.observe(this.priorityChartRef.nativeElement);
        // Also observe the parent container
        const parentContainer = this.priorityChartRef.nativeElement.closest('.chart-container');
        if (parentContainer) {
          this.resizeObserver.observe(parentContainer);
        }
      }
      if (this.statusChartRef?.nativeElement) {
        this.resizeObserver.observe(this.statusChartRef.nativeElement);
        // Also observe the parent container
        const parentContainer = this.statusChartRef.nativeElement.closest('.chart-container');
        if (parentContainer) {
          this.resizeObserver.observe(parentContainer);
        }
      }
    }
  }

  private resizeCharts(): void {
    // Force resize with multiple attempts to ensure it works
    if (this.priorityChart) {
      // First attempt: standard resize
      this.priorityChart.resize();
      
      // Second attempt: force update
      setTimeout(() => {
        if (this.priorityChart) {
          this.priorityChart.resize();
          this.priorityChart.update('none');
        }
      }, 10);
      
      // Third attempt: another resize after update
      setTimeout(() => {
        if (this.priorityChart) {
          this.priorityChart.resize();
        }
      }, 50);
    }
    
    if (this.statusChart) {
      // First attempt: standard resize
      this.statusChart.resize();
      
      // Second attempt: force update
      setTimeout(() => {
        if (this.statusChart) {
          this.statusChart.resize();
          this.statusChart.update('none');
        }
      }, 10);
      
      // Third attempt: another resize after update
      setTimeout(() => {
        if (this.statusChart) {
          this.statusChart.resize();
        }
      }, 50);
    }
  }

  onWindowResize(): void {
    // Debounce resize events
    clearTimeout(this.resizeTimeout);
    this.resizeTimeout = setTimeout(() => {
      this.resizeCharts();
    }, 100);
  }

  setupMutationObserver(): void {
    if (typeof MutationObserver !== 'undefined') {
      this.mutationObserver = new MutationObserver((mutations) => {
        // Check if any mutation affects the chart containers
        const hasRelevantMutation = mutations.some(mutation => {
          return mutation.type === 'attributes' && 
                 (mutation.attributeName === 'style' || mutation.attributeName === 'class');
        });

        if (hasRelevantMutation) {
          clearTimeout(this.resizeTimeout);
          this.resizeTimeout = setTimeout(() => {
            this.resizeCharts();
          }, 100);
        }
      });

      // Observe the charts grid container for style changes
      const chartsGrid = document.querySelector('.charts-grid');
      if (chartsGrid) {
        this.mutationObserver.observe(chartsGrid, {
          attributes: true,
          attributeFilter: ['style', 'class']
        });
      }
    }
  }

  // Public method to manually trigger chart resize (useful for debugging)
  public forceResize(): void {
    this.resizeCharts();
  }

  // Filter methods (copied from task-table component)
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
          const taskProjectId = typeof task.project_id === 'string' 
            ? task.project_id 
            : task.project_id?._id;
          projectMatch = String(taskProjectId) === String(this.selectedProjectId);
        }
      }

      // User filter
      let userMatch = true;
      if (this.selectedUsers.length > 0) {
        // Check if any of the selected users are assigned to this task
        const taskAssigneeIds = task.assigned_to.map(user => 
          typeof user === 'string' ? user : user._id
        );
        userMatch = this.selectedUsers.some(selectedUserId => 
          taskAssigneeIds.includes(selectedUserId)
        );
      }

      return projectMatch && userMatch;
    });
  }

  onProjectFilterChange(projectId: string): void {
    this.selectedProjectId = projectId === 'all' ? null : projectId;
    this.showProjectDropdown = false;
    this.calculateData();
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

  // User filter methods
  loadOrganizationMembers(): void {
    this.teamService.getOrganizationMembers().subscribe({
      next: (res: any) => {
        if (res.success) {
          this.organizationMembers = res.data.members;
          this.filteredUsers = [...this.organizationMembers];
          // Recalculate mixed stats when organization members are loaded
          this.calculateMixedStats();
        }
      },
      error: (error) => {
        console.error('Error loading organization members:', error);
      }
    });
  }

  loadOrganizationTaskTypes(): void {
    this.organizationService.getCurrentOrganization().subscribe({
      next: (response: any) => {
        if (response.success && response.data.organization) {
          this.organizationTaskTypes = response.data.organization.task_types || [];
          // Recalculate data when organization task types are loaded
          this.calculateData();
        }
      },
      error: (error) => {
        console.error('Error loading organization task types:', error);
        // Fallback to default task types if organization data fails
        this.organizationTaskTypes = ['task', 'bug', 'feature', 'improvement', 'epic'];
        this.calculateData();
      }
    });
  }

  toggleUserDropdown(): void {
    this.showUserDropdown = !this.showUserDropdown;
    this.assignDropdownClicked = true;
  }

  onUserSearchChange(): void {
    this.filteredUsers = this.organizationMembers.filter(user =>
      `${user.first_name} ${user.last_name}`.toLowerCase().includes(this.assignSearchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(this.assignSearchTerm.toLowerCase())
    );
  }

  onUserSearchFocus(): void {
    this.showUserDropdown = true;
  }

  onUserSearchBlur(): void {
    setTimeout(() => {
      if (!this.assignDropdownClicked) {
        this.showUserDropdown = false;
      }
      this.assignDropdownClicked = false;
    }, 150);
  }

  onUserDropdownClick(): void {
    this.assignDropdownClicked = true;
  }

  onUserSelectionChange(user: any, event: Event): void {
    event.stopPropagation();
    const userId = user._id;
    if (this.selectedUsers.includes(userId)) {
      this.selectedUsers = this.selectedUsers.filter(id => id !== userId);
    } else {
      this.selectedUsers.push(userId);
    }
    this.calculateData();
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
    this.calculateData();
  }

  isAllUsersSelected(): boolean {
    return this.selectedUsers.length === this.organizationMembers.length && this.organizationMembers.length > 0;
  }
}
