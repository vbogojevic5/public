import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { OrganizationService } from '../../services/organization.service';

@Component({
  selector: 'app-modal-create-organization',
  templateUrl: './modal-create-organization.component.html',
  styleUrls: ['./modal-create-organization.component.css']
})
export class ModalCreateOrganizationComponent {
  @Input() show = false;
  @Output() closed = new EventEmitter<void>();
  @Output() created = new EventEmitter<any>();

  organizationLoading = false;
  organizationError: string | null = null;
  organizationForm: FormGroup;
  showSizeDropdown = false;
  selectedSizeName = '1-10 employees';

  constructor(
    private organizationService: OrganizationService,
    private formBuilder: FormBuilder
  ) {
    // Initialize organization form
    this.organizationForm = this.formBuilder.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      description: [''],
      industry: [''],
      size: ['1-10', [Validators.required]]
    });
  }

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
    if (this.organizationForm.valid) {
      this.organizationLoading = true;
      this.organizationError = null;

      const organizationData = this.organizationForm.value;

      this.organizationService.createOrganization(organizationData).subscribe({
        next: (response: any) => {
          this.organizationLoading = false;
          if (response.success) {
            this.created.emit(response.data.organization);
            this.close();
          } else {
            this.organizationError = response.message || 'Failed to create organization. Please try again.';
          }
        },
        error: (error: any) => {
          this.organizationLoading = false;
          this.organizationError = error.error?.message || 'Failed to create organization. Please try again.';
        }
      });
    } else {
      this.markFormGroupTouched(this.organizationForm);
    }
  }

  private resetForm(): void {
    this.organizationForm.reset({
      name: '',
      description: '',
      industry: '',
      size: '1-10'
    });
    this.selectedSizeName = '1-10 employees';
    this.showSizeDropdown = false;
    this.organizationError = null;
  }

  // Dropdown methods
  toggleSizeDropdown(): void {
    this.showSizeDropdown = !this.showSizeDropdown;
  }

  selectSize(value: string, displayName: string): void {
    this.organizationForm.patchValue({ size: value });
    this.selectedSizeName = displayName;
    this.showSizeDropdown = false;
  }

  onSizeDropdownBlur(): void {
    setTimeout(() => {
      this.showSizeDropdown = false;
    }, 150);
  }

  getFieldError(fieldName: string): string {
    const field = this.organizationForm.get(fieldName);
    if (field?.errors && field.touched) {
      if (field.errors['required']) {
        return `${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)} is required`;
      }
      if (field.errors['minlength']) {
        const minLength = field.errors['minlength'].requiredLength;
        return `${fieldName.charAt(0).toUpperCase() + fieldName.slice(1)} must be at least ${minLength} characters long`;
      }
    }
    return '';
  }

  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.keys(formGroup.controls).forEach(field => {
      const control = formGroup.get(field);
      control?.markAsTouched({ onlySelf: true });
    });
  }
}
