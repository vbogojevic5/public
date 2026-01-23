import { Component, EventEmitter, Input, Output } from '@angular/core';
import { OrganizationService } from '../../services/organization.service';

@Component({
  selector: 'app-modal-invite-users',
  templateUrl: './modal-invite-users.component.html',
  styleUrls: ['./modal-invite-users.component.css']
})
export class ModalInviteUsersComponent {
  @Input() show = false;
  @Output() closed = new EventEmitter<void>();
  @Output() invited = new EventEmitter<string>();

  inviteLoading = false;
  inviteError: string | null = null;
  inviteForm = { email: '' };

  constructor(private organizationService: OrganizationService) {}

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
    if (!this.inviteForm.email.trim()) return;
    this.inviteLoading = true;
    this.inviteError = null;

    this.organizationService.createInvitation({ email: this.inviteForm.email.trim() }).subscribe({
      next: (response: any) => {
        this.inviteLoading = false;
        if (response.success) {
          this.invited.emit(this.inviteForm.email.trim());
          this.close();
        } else {
          this.inviteError = response.message || 'Failed to send invitation. Please try again.';
        }
      },
      error: () => {
        this.inviteLoading = false;
        this.inviteError = 'Failed to send invitation. Please try again.';
      }
    });
  }

  private resetForm(): void {
    this.inviteForm = { email: '' };
    this.inviteError = null;
  }
}


