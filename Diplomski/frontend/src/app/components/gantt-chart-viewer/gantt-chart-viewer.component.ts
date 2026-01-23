import { Component, OnInit, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { Task } from '../../models/task.model';
import { Organization } from '../../models/organization.model';

interface GanttTask {
  task: Task;
  startDate: Date;
  endDate: Date;
  duration: number;
  rowIndex: number;
  leftPosition: number;
  width: number;
  stackLevel: number;
  totalStackHeight: number;
}

interface GanttRow {
  taskType: string;
  tasks: GanttTask[];
}

@Component({
  selector: 'app-gantt-chart-viewer',
  templateUrl: './gantt-chart-viewer.component.html',
  styleUrls: ['./gantt-chart-viewer.component.css']
})
export class GanttChartViewerComponent implements OnInit, OnChanges {
  @Input() tasks: Task[] = [];
  @Input() organization: Organization | null = null;
  @Input() showProjectFilter: boolean = true;
  @Input() projects: any[] = [];
  @Input() selectedProjectId: string | null = null;
  @Output() taskClick = new EventEmitter<Task>();
  @Output() projectFilterChange = new EventEmitter<string>();

  // Calendar navigation
  currentDate = new Date();
  displayMonthYear = '';

  // Filtered tasks
  filteredTasks: Task[] = [];

  // Priority filter properties
  selectedPriorities: string[] = ['low', 'medium', 'high', 'urgent'];
  priorityOptions = [
    { value: 'low', label: 'Low', color: '#10B981' },
    { value: 'medium', label: 'Medium', color: '#F59E0B' },
    { value: 'high', label: 'High', color: '#EF4444' },
    { value: 'urgent', label: 'Urgent', color: '#DC2626' }
  ];

  // Calendar data
  daysInMonth: number[] = [];
  dayNames: string[] = [];
  ganttRows: GanttRow[] = [];

  // Month names
  monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // Day names
  dayNameShort = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Organization task types
  availableTaskTypes: string[] = ['task', 'bug', 'feature', 'improvement', 'epic'];

  // Project dropdown state
  showProjectDropdown = false;

  ngOnInit(): void {
    this.currentDate = new Date();
    this.initializeCalendar();
    this.updateTaskTypes();
    this.filterTasks();
    this.generateGanttData();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['tasks'] && !changes['tasks'].firstChange) {
      this.filterTasks();
      this.generateGanttData();
    }
    if (changes['organization'] && !changes['organization'].firstChange) {
      this.updateTaskTypes();
      this.generateGanttData();
    }
    if (changes['selectedProjectId'] && !changes['selectedProjectId'].firstChange) {
      this.filterTasks();
      this.generateGanttData();
    }
  }

  updateTaskTypes(): void {
    if (this.organization?.task_types && this.organization.task_types.length > 0) {
      this.availableTaskTypes = this.organization.task_types;
    }
  }

  initializeCalendar(): void {
    this.generateDaysInMonth();
    this.updateDisplayMonthYear();
  }

  generateDaysInMonth(): void {
    const year = this.currentDate.getFullYear();
    const month = this.currentDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    this.daysInMonth = Array.from({ length: daysInMonth }, (_, i) => i + 1);
    
    // Generate day names
    this.dayNames = this.daysInMonth.map(day => {
      const date = new Date(year, month, day);
      return this.dayNameShort[date.getDay()];
    });
  }

  filterTasks(): void {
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
          projectMatch = taskProjectId === this.selectedProjectId;
        }
      }
      
      // Priority filter
      const priorityMatch = this.selectedPriorities.includes(task.priority);
      
      return projectMatch && priorityMatch;
    });
  }

  generateGanttData(): void {
    this.ganttRows = [];
    
    // Get organization task types (normalized to lowercase for comparison)
    const orgTaskTypes = this.availableTaskTypes.map(type => type.toLowerCase());
    
    // Separate tasks into those with valid types and those with deleted/missing types
    const tasksWithValidTypes: Task[] = [];
    const tasksWithDeletedTypes: Task[] = [];
    
    this.filteredTasks.forEach(task => {
      const taskType = task.type?.toLowerCase();
      if (taskType && orgTaskTypes.includes(taskType)) {
        // Task has a type that exists in organization
        tasksWithValidTypes.push(task);
      } else {
        // Task has a deleted type, no type, or a type not in organization
        tasksWithDeletedTypes.push(task);
      }
    });
    
    // Create rows for ALL organization task types (even if they have 0 tasks)
    // Sort organization task types for consistent display
    const sortedOrgTaskTypes = [...this.availableTaskTypes].sort();
    
    sortedOrgTaskTypes.forEach((taskType, typeIndex) => {
      const taskTypeLower = taskType.toLowerCase();
      const tasksOfType = tasksWithValidTypes.filter(task => 
        task.type && task.type.toLowerCase() === taskTypeLower
      );
      const ganttTasks: GanttTask[] = [];
      
      // First, create all gantt tasks
      tasksOfType.forEach((task, taskIndex) => {
        const ganttTask = this.createGanttTask(task, typeIndex, taskIndex);
        if (ganttTask) {
          ganttTasks.push(ganttTask);
        }
      });
      
      // Then, calculate stacking for overlapping tasks
      this.calculateTaskStacking(ganttTasks);
      
      // Add row even if it has 0 tasks
      this.ganttRows.push({
        taskType: taskType,
        tasks: ganttTasks
      });
    });
    
    // Create "Default" row at the bottom for tasks with deleted/missing types
    if (tasksWithDeletedTypes.length > 0) {
      const ganttTasks: GanttTask[] = [];
      const defaultTypeIndex = sortedOrgTaskTypes.length;
      
      tasksWithDeletedTypes.forEach((task, taskIndex) => {
        const ganttTask = this.createGanttTask(task, defaultTypeIndex, taskIndex);
        if (ganttTask) {
          ganttTasks.push(ganttTask);
        }
      });
      
      // Calculate stacking for overlapping tasks in Default row
      this.calculateTaskStacking(ganttTasks);
      
      // Add Default row at the bottom
      this.ganttRows.push({
        taskType: 'Default',
        tasks: ganttTasks
      });
    }
  }

  createGanttTask(task: Task, typeIndex: number, taskIndex: number): GanttTask | null {
    const currentYear = this.currentDate.getFullYear();
    const currentMonth = this.currentDate.getMonth();
    
    let startDate: Date;
    let endDate: Date;
    
    // Determine start and end dates
    if (task.start_date && task.due_date) {
      startDate = new Date(task.start_date);
      endDate = new Date(task.due_date);
    } else if (task.start_date) {
      startDate = new Date(task.start_date);
      endDate = new Date(task.start_date);
      endDate.setDate(endDate.getDate() + 1);
    } else if (task.due_date) {
      endDate = new Date(task.due_date);
      startDate = new Date(task.due_date);
      startDate.setDate(startDate.getDate() - 1);
    } else {
      return null;
    }
    
    // Check if task overlaps with current month
    const taskStartMonth = startDate.getMonth();
    const taskEndMonth = endDate.getMonth();
    const taskStartYear = startDate.getFullYear();
    const taskEndYear = endDate.getFullYear();
    
    const taskEndsBeforeMonth = taskEndYear < currentYear || 
                                (taskEndYear === currentYear && taskEndMonth < currentMonth);
    const taskStartsAfterMonth = taskStartYear > currentYear || 
                                (taskStartYear === currentYear && taskStartMonth > currentMonth);
    
    if (taskEndsBeforeMonth || taskStartsAfterMonth) {
      return null;
    }
    
    // Calculate visible start and end dates within the current month
    const monthStart = new Date(currentYear, currentMonth, 1);
    monthStart.setHours(0, 0, 0, 0);
    const monthEnd = new Date(currentYear, currentMonth + 1, 0);
    monthEnd.setHours(23, 59, 59, 999);
    
    // Clamp start date to month boundaries
    let visibleStartDate = startDate < monthStart ? new Date(monthStart) : new Date(startDate);
    
    // Check if original endDate is at the start of a day (00:00:00) - this often means it represents the end of the previous day
    const endDateAtStartOfDay = endDate.getHours() === 0 && 
                                 endDate.getMinutes() === 0 && 
                                 endDate.getSeconds() === 0 &&
                                 endDate.getMilliseconds() === 0;
    
    // Track if we adjusted the end date to the previous day
    let endDateAdjusted = false;
    
    // If end date is at start of day, treat it as the end of previous day for display purposes
    let adjustedEndDate = new Date(endDate);
    if (endDateAtStartOfDay && endDate.getTime() > monthStart.getTime()) {
      adjustedEndDate = new Date(endDate);
      adjustedEndDate.setDate(adjustedEndDate.getDate() - 1);
      adjustedEndDate.setHours(23, 59, 59, 999);
      endDateAdjusted = true;
    }
    
    // Clamp end date to month boundaries (using adjusted date if applicable)
    let visibleEndDate = adjustedEndDate > monthEnd ? new Date(monthEnd) : new Date(adjustedEndDate);
    
    // Ensure visibleEndDate is not before monthStart
    if (visibleEndDate < monthStart) {
      visibleEndDate = new Date(monthStart);
    }
    
    if (visibleEndDate < visibleStartDate) {
      return null;
    }
    
    // Calculate day numbers directly from the visible dates
    // Use getDate() which returns the day of the month (1-31)
    const startDay = visibleStartDate.getDate();
    
    // For end day, use the adjusted end date's day if we adjusted it
    // Otherwise, use the visible end date's day
    let endDay: number;
    if (endDateAdjusted) {
      // We adjusted the end date to the previous day, so use that day
      endDay = adjustedEndDate.getDate();
    } else {
      // Use the day from visibleEndDate
      endDay = visibleEndDate.getDate();
    }
    
    // Ensure endDay is not before startDay
    if (endDay < startDay) {
      endDay = startDay;
    }
    
    // Calculate duration in days (inclusive of both start and end days)
    // Use day numbers for accurate calculation
    const duration = endDay - startDay + 1;
    
    // Calculate position and width based on day numbers
    // Each day takes up equal space: 1 / daysInMonth.length of the total width
    // Left position: (day number - 1) / total days in month
    const leftPosition = ((startDay - 1) / this.daysInMonth.length) * 100;
    
    // Width: number of days / total days in month
    // For inclusive calculation: (endDay - startDay + 1) days
    const width = (duration / this.daysInMonth.length) * 100;
    
    return {
      task: task,
      startDate: visibleStartDate,
      endDate: visibleEndDate,
      duration: duration,
      rowIndex: typeIndex,
      leftPosition: leftPosition,
      width: width,
      stackLevel: 0,
      totalStackHeight: 1
    };
  }

  calculateTaskStacking(tasks: GanttTask[]): void {
    if (tasks.length === 0) return;
    
    tasks.sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
    
    tasks.forEach(task => {
      task.stackLevel = 0;
      task.totalStackHeight = 1;
    });
    
    for (let i = 0; i < tasks.length; i++) {
      const currentTask = tasks[i];
      let maxStackLevel = 0;
      
      for (let j = 0; j < i; j++) {
        const previousTask = tasks[j];
        
        if (this.tasksOverlap(currentTask, previousTask)) {
          maxStackLevel = Math.max(maxStackLevel, previousTask.stackLevel + 1);
        }
      }
      
      currentTask.stackLevel = maxStackLevel;
    }
    
    const maxStackLevel = Math.max(...tasks.map(task => task.stackLevel));
    tasks.forEach(task => {
      task.totalStackHeight = maxStackLevel + 1;
    });
  }

  tasksOverlap(task1: GanttTask, task2: GanttTask): boolean {
    return task1.startDate <= task2.endDate && task2.startDate <= task1.endDate;
  }

  isToday(day: number): boolean {
    const today = new Date();
    return today.getDate() === day && 
           today.getMonth() === this.currentDate.getMonth() && 
           today.getFullYear() === this.currentDate.getFullYear();
  }

  onProjectFilterChange(projectId: string): void {
    this.projectFilterChange.emit(projectId);
    this.showProjectDropdown = false;
  }

  getSelectedProjectName(): string {
    if (!this.selectedProjectId) {
      return 'All Projects';
    }
    if (this.selectedProjectId === 'general') {
      return 'General Tasks';
    }
    const project = this.projects.find(p => p._id === this.selectedProjectId);
    return project ? project.name : 'All Projects';
  }

  onPriorityToggle(priority: string): void {
    if (this.selectedPriorities.includes(priority)) {
      this.selectedPriorities = this.selectedPriorities.filter(p => p !== priority);
    } else {
      this.selectedPriorities.push(priority);
    }
    this.filterTasks();
    this.generateGanttData();
  }

  isPrioritySelected(priority: string): boolean {
    return this.selectedPriorities.includes(priority);
  }

  toggleProjectDropdown(): void {
    this.showProjectDropdown = !this.showProjectDropdown;
  }

  onProjectDropdownBlur(): void {
    setTimeout(() => {
      this.showProjectDropdown = false;
    }, 200);
  }

  onProjectDropdownClick(): void {
    // Prevent blur event from firing when clicking on dropdown
    this.showProjectDropdown = !this.showProjectDropdown;
  }

  goToPreviousMonth(): void {
    this.currentDate.setMonth(this.currentDate.getMonth() - 1);
    this.initializeCalendar();
    this.generateGanttData();
  }

  goToNextMonth(): void {
    this.currentDate.setMonth(this.currentDate.getMonth() + 1);
    this.initializeCalendar();
    this.generateGanttData();
  }

  goToCurrentMonth(): void {
    this.currentDate = new Date();
    this.initializeCalendar();
    this.generateGanttData();
  }

  onTaskClick(task: Task): void {
    this.taskClick.emit(task);
  }

  getTaskTypeColor(type: string): string {
    const colors = {
      'bug': '#ef4444',
      'feature': '#3b82f6',
      'improvement': '#8b5cf6',
      'task': '#10b981',
      'epic': '#f59e0b',
      'design': '#8b5cf6',
      'fix': '#ef4444',
      'other': '#6b7280'
    };
    return colors[type.toLowerCase() as keyof typeof colors] || colors['other'];
  }

  getTaskPriorityColor(priority: string): string {
    const colors = {
      'low': '#10B981',
      'medium': '#F59E0B',
      'high': '#EF4444',
      'urgent': '#DC2626'
    };
    return colors[priority.toLowerCase() as keyof typeof colors] || colors['medium'];
  }

  getPriorityTaskCount(priority: string): number {
    return this.filteredTasks.filter(task => task.priority === priority).length;
  }

  updateDisplayMonthYear(): void {
    this.displayMonthYear = `${this.monthNames[this.currentDate.getMonth()]} ${this.currentDate.getFullYear()}`;
  }
}
