import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';

@Component({
  selector: 'app-modal-task-settings',
  templateUrl: './modal-task-settings.component.html',
  styleUrls: ['./modal-task-settings.component.css']
})
export class ModalTaskSettingsComponent implements OnInit {
  @Input() show = false;
  @Input() currentTaskLimit = 10;
  @Output() closed = new EventEmitter<void>();
  @Output() settingsChanged = new EventEmitter<number>();

  taskLimit = 10;

  ngOnInit(): void {
    this.taskLimit = this.currentTaskLimit;
  }

  ngOnChanges(): void {
    if (this.currentTaskLimit) {
      this.taskLimit = this.currentTaskLimit;
    }
  }

  close(): void {
    this.closed.emit();
  }

  onTaskLimitChange(): void {
    // Ensure the value is within bounds
    if (this.taskLimit < 1) {
      this.taskLimit = 1;
    } else if (this.taskLimit > 100) {
      this.taskLimit = 100;
    }
  }

  increaseLimit(): void {
    if (this.taskLimit < 100) {
      this.taskLimit++;
    }
  }

  decreaseLimit(): void {
    if (this.taskLimit > 1) {
      this.taskLimit--;
    }
  }

  resetToDefault(): void {
    this.taskLimit = 10;
  }

  saveSettings(): void {
    this.settingsChanged.emit(this.taskLimit);
    this.close();
  }
}