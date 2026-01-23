import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ProjectService } from '../../services/project.service';
import { Project } from '../../models/project.model';

@Component({
  selector: 'app-modal-create-project',
  templateUrl: './modal-create-project.component.html',
  styleUrls: ['./modal-create-project.component.css']
})
export class ModalCreateProjectComponent {
  @Input() show = false;
  @Output() closed = new EventEmitter<void>();
  @Output() created = new EventEmitter<Project>();

  createProjectLoading = false;
  createProjectError: string | null = null;
  createProjectForm = {
    name: '',
    description: '',
    client: '',
    start_date: '',
    end_date: ''
  };

  constructor(private projectService: ProjectService) {}

  open(): void {
    this.show = true;
    this.resetForm();
  }

  close(): void {
    this.show = false;
    this.resetForm();
    this.closed.emit();
  }

  submit(): void {
    if (!this.createProjectForm.name.trim()) return;
    this.createProjectLoading = true;
    this.createProjectError = null;

    const projectData = {
      name: this.createProjectForm.name.trim(),
      description: this.createProjectForm.description.trim() || undefined,
      client: this.createProjectForm.client.trim() || undefined,
      start_date: this.createProjectForm.start_date || undefined,
      end_date: this.createProjectForm.end_date || undefined
    };

    this.projectService.createProject(projectData).subscribe({
      next: (response: any) => {
        this.createProjectLoading = false;
        if (response.success) {
          this.created.emit(response.data.project);
          this.close();
        } else {
          this.createProjectError = response.message || 'Failed to create project. Please try again.';
        }
      },
      error: () => {
        this.createProjectLoading = false;
        this.createProjectError = 'Failed to create project. Please try again.';
      }
    });
  }

  private resetForm(): void {
    this.createProjectForm = {
      name: '',
      description: '',
      client: '',
      start_date: '',
      end_date: ''
    };
    this.createProjectError = null;
  }
}


