import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { AuthService, User } from '../../services/auth.service';
import { OrganizationService } from '../../services/organization.service';
import { Organization, UpdateOrganizationRequest } from '../../models/organization.model';

@Component({
  selector: 'app-organization-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './organization-settings.component.html',
  styleUrls: ['./organization-settings.component.css']
})
export class OrganizationSettingsComponent implements OnInit, OnDestroy {
  currentUser$ = this.authService.currentUser$;
  organization: Organization | null = null;
  loading = false;
  isOwner = false;
  
  // Edit organization modal
  showEditOrganizationModal = false;
  savingOrganization = false;
  
  // Organization size calculation
  memberCount = 0;
  
  organizationForm: FormGroup;
  taskTypeForm: FormGroup;
  
  // View members modal
  showViewMembersModal = false;
  organizationMembers: any[] = [];
  membersLoading = false;
  
  // Slack integration
  slackIntegration: any = null;
  slackLoading = false;
  slackLoadingMessage = '';
  showSlackChannelModal = false;
  availableChannels: any[] = [];
  selectedChannels: any[] = [];
  channelsLoading = false;
  savingChannels = false;

  // Custom messages
  customMessageSuccess: string | null = null;
  customMessageError: string | null = null;

  // Custom confirmation dialog
  showConfirmDialog = false;
  confirmMessage = '';
  confirmCallback: (() => void) | null = null;

  // Custom Slack message
  showCustomSlackMessageModal = false;
  slackMessageType: 'message' | 'poll' | null = null;
  customSlackMessage = '';
  selectedSlackChannel = '';
  sendingCustomMessage = false;

  // Poll creation
  pollQuestion = '';
  pollOptions: string[] = ['', ''];
  creatingPoll = false;

  // Channel dropdown
  showChannelDropdown = false;

  // Organization size dropdown
  showSizeDropdown = false;
  
  private subscriptions: Subscription[] = [];

  constructor(
    private authService: AuthService,
    private organizationService: OrganizationService,
    private router: Router,
    private fb: FormBuilder
  ) {
    this.organizationForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      description: [''],
      industry: [''],
      size: ['']
    });

    this.taskTypeForm = this.fb.group({
      newTaskType: ['', [Validators.required, Validators.minLength(2)]]
    });
  }

  ngOnInit(): void {
    this.loadOrganizationData();
  }

  // Custom confirmation dialog methods
  showConfirmation(message: string, callback: () => void): void {
    this.confirmMessage = message;
    this.confirmCallback = callback;
    this.showConfirmDialog = true;
  }

  confirmAction(): void {
    if (this.confirmCallback) {
      this.confirmCallback();
    }
    this.closeConfirmDialog();
  }

  closeConfirmDialog(): void {
    this.showConfirmDialog = false;
    this.confirmMessage = '';
    this.confirmCallback = null;
  }

  // Show message in modal
  showMessage(message: string, isError: boolean = false): void {
    if (isError) {
      this.customMessageError = message;
      this.customMessageSuccess = null;
    } else {
      this.customMessageSuccess = message;
      this.customMessageError = null;
    }
    this.showConfirmDialog = true;
    this.confirmMessage = '';
    
    // Auto-close after 3 seconds
    setTimeout(() => {
      this.closeConfirmDialog();
    }, 3000);
  }

  // Clear messages after a delay
  clearMessages(): void {
    setTimeout(() => {
      this.customMessageSuccess = null;
      this.customMessageError = null;
    }, 5000);
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  loadOrganizationData(): void {
    this.loading = true;
    
    const userSub = this.currentUser$.subscribe(user => {
      if (user) {
        const currentOrg = this.getCurrentOrganization(user);
        if (currentOrg) {
          this.isOwner = this.isUserOwner(user);
          // Fetch full organization details from API to get latest data including task_types
          this.loadOrganization(currentOrg._id);
        } else {
          this.router.navigate(['/dashboard']);
        }
      } else {
        this.loading = false;
      }
    });
    
    this.subscriptions.push(userSub);
  }

  loadOrganization(organizationId: string): void {
    const sub = this.organizationService.getOrganizationById(organizationId).subscribe({
      next: (response) => {
        if (response.success) {
          this.organization = response.data.organization;
          console.log('Organization data:', this.organization);
          console.log('Organization avatar_url:', this.organization?.avatar_url);
          this.populateForm();
          // Load organization members for size calculation
          this.loadOrganizationMembers();
          // Load Slack integration status if user is owner
          if (this.isOwner) {
            this.loadSlackIntegration();
          }
        }
        this.loading = false;
      },
      error: (error) => {
        this.loading = false;
      }
    });
    
    this.subscriptions.push(sub);
  }

  getCurrentOrganization(user: User): Organization | null {
    if (!user.organizations || user.organizations.length === 0) return null;
    
    const activeOrgId = user.settings?.active_organization_id;
    if (!activeOrgId) return null;
    
    const membership = user.organizations.find((org: any) => {
      const orgId = typeof org.organization_id === 'string' ? org.organization_id : org.organization_id._id;
      return orgId === activeOrgId;
    });
    
    if (membership && typeof membership.organization_id === 'object') {
      return membership.organization_id as Organization;
    }
    
    return null;
  }

  isUserOwner(user: User): boolean {
    if (!user.organizations || user.organizations.length === 0) return false;
    
    const activeOrgId = user.settings?.active_organization_id;
    if (!activeOrgId) return false;
    
    const membership = user.organizations.find((org: any) => {
      const orgId = typeof org.organization_id === 'string' ? org.organization_id : org.organization_id._id;
      return orgId === activeOrgId;
    });
    
    return membership?.role === 'owner';
  }

  populateForm(): void {
    if (this.organization) {
      this.organizationForm.patchValue({
        name: this.organization.name,
        description: this.organization.description || '',
        industry: this.organization.industry || '',
        size: this.organization.size || ''
      });
    }
  }

  // Edit organization modal methods
  openEditOrganizationModal(): void {
    this.showEditOrganizationModal = true;
    this.populateForm();
  }

  closeEditOrganizationModal(): void {
    this.showEditOrganizationModal = false;
    this.showSizeDropdown = false;
  }

  getOrganizationSize(): string {
    if (!this.organization) return 'Not specified';
    
    // Use the calculated memberCount from loaded members, fallback to database value
    const count = this.memberCount || this.organization.member_count || 0;
    return count.toString();
  }

  saveOrganization(): void {
    if (this.organizationForm.valid && this.organization) {
      this.savingOrganization = true;
      
      const updateData: UpdateOrganizationRequest = {
        name: this.organizationForm.value.name,
        description: this.organizationForm.value.description,
        industry: this.organizationForm.value.industry,
        size: this.organizationForm.value.size,
        task_types: this.organization.task_types
      };

      const sub = this.organizationService.updateOrganization(updateData).subscribe({
        next: (response) => {
          if (response.success) {
            this.organization = response.data.organization;
            this.closeEditOrganizationModal();
            this.savingOrganization = false;
            // Refresh user data to get updated organization info
            this.authService.refreshUserData();
          }
        },
        error: (error) => {
          this.savingOrganization = false;
          // Handle error - you could show a toast notification here
        }
      });
      
      this.subscriptions.push(sub);
    }
  }

  onAvatarSelected(event: any): void {
    const file = event.target.files?.[0];
    if (!file || !this.organization) return;

    // Validate file type
    if (!file.type.match('image.*')) {
      this.showMessage('Please select a valid image file', true);
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      this.showMessage('Image size must be less than 5MB', true);
      return;
    }

    // Upload avatar
    this.savingOrganization = true;
    const sub = this.organizationService.uploadOrganizationAvatar(file).subscribe({
      next: (response) => {
        if (response.success) {
          this.organization!.avatar_url = response.data.avatar_url;
          this.savingOrganization = false;
          this.showMessage('Avatar uploaded successfully');
        }
      },
      error: (error) => {
        this.savingOrganization = false;
        this.showMessage('Error uploading avatar', true);
      }
    });
    
    this.subscriptions.push(sub);
  }

  addTaskType(): void {
    const newTaskTypeValue = this.taskTypeForm.get('newTaskType')?.value?.trim();
    
    if (this.taskTypeForm.valid && newTaskTypeValue) {
      if (!this.organization) return;
      
      if (!this.organization.task_types) {
        this.organization.task_types = [];
      }
      
      if (!this.organization.task_types.includes(newTaskTypeValue)) {
        this.organization.task_types.push(newTaskTypeValue);
        this.taskTypeForm.reset();
        this.saveTaskTypes();
      }
    }
  }

  removeTaskType(taskType: string): void {
    if (!this.organization?.task_types) return;
    
    const index = this.organization.task_types.indexOf(taskType);
    if (index > -1) {
      this.organization.task_types.splice(index, 1);
      this.saveTaskTypes();
    }
  }

  private saveTaskTypes(): void {
    if (!this.organization) return;
    
    const updateData: UpdateOrganizationRequest = {
      task_types: this.organization.task_types
    };

    const sub = this.organizationService.updateOrganization(updateData).subscribe({
      next: (response) => {
        if (response.success) {
          this.organization = response.data.organization;
        }
      },
      error: (error) => {
        // Handle error - you could show a toast notification here
      }
    });
    
    this.subscriptions.push(sub);
  }

  getInitials(): string {
    if (!this.organization?.name) return 'O';
    return this.organization.name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .substring(0, 2);
  }

  goBack(): void {
    window.history.back();
  }

  // View members modal methods
  openViewMembersModal(): void {
    this.showViewMembersModal = true;
    this.loadOrganizationMembers();
  }

  closeViewMembersModal(): void {
    this.showViewMembersModal = false;
    this.organizationMembers = [];
  }

  loadOrganizationMembers(): void {
    if (!this.organization) return;
    
    this.membersLoading = true;
    const sub = this.organizationService.getOrganizationMembers(this.organization._id).subscribe({
      next: (response) => {
        if (response.success) {
          this.organizationMembers = response.data.members;
          this.memberCount = this.organizationMembers.length;
        }
        this.membersLoading = false;
      },
      error: (error) => {
        this.membersLoading = false;
      }
    });
    
    this.subscriptions.push(sub);
  }

  getMemberInitials(firstName: string, lastName: string): string {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  }

  viewUserProfile(member: any): void {
    // Navigate to user profile or open user details modal
    this.router.navigate(['/profile', member._id]);
  }

  kickMember(member: any): void {
    if (!this.organization || !member._id) return;

    this.showConfirmation(
      `Are you sure you want to kick ${member.first_name} ${member.last_name} from the organization? They will be removed from all projects, teams, and tasks.`,
      () => this.performKickMember(member)
    );
  }

  performKickMember(member: any): void {
    if (!member._id) return;

    this.membersLoading = true;
    const sub = this.organizationService.kickUser(member._id).subscribe({
      next: (response) => {
        this.membersLoading = false;
        if (response.success) {
          this.showMessage(`${member.first_name} ${member.last_name} has been removed from the organization`);
          // Reload members list
          this.loadOrganizationMembers();
          // Refresh user data to update organization info
          this.authService.refreshUserData();
        } else {
          this.showMessage(response.message || 'Failed to kick member', true);
        }
      },
      error: (error) => {
        this.membersLoading = false;
        this.showMessage(error.error?.message || 'Failed to kick member', true);
      }
    });

    this.subscriptions.push(sub);
  }

  promoteMember(member: any): void {
    if (!this.organization || !member._id) return;
    
    // Only promote employees to manager
    if (member.role !== 'employee') return;

    this.showConfirmation(
      `Promote ${member.first_name} ${member.last_name} to Manager? They will gain permissions to create projects, manage teams, and invite members.`,
      () => this.performPromoteMember(member)
    );
  }

  performPromoteMember(member: any): void {
    if (!member._id) return;

    this.membersLoading = true;
    const sub = this.organizationService.changeMemberRole(member._id, 'manager').subscribe({
      next: (response) => {
        this.membersLoading = false;
        if (response.success) {
          this.showMessage(`${member.first_name} ${member.last_name} has been promoted to Manager`);
          // Reload members list
          this.loadOrganizationMembers();
          // Refresh user data
          this.authService.refreshUserData();
        } else {
          this.showMessage(response.message || 'Failed to promote member', true);
        }
      },
      error: (error) => {
        this.membersLoading = false;
        this.showMessage(error.error?.message || 'Failed to promote member', true);
      }
    });

    this.subscriptions.push(sub);
  }

  // Slack Integration Methods
  loadSlackIntegration(): void {
    if (!this.organization) return;
    
    this.slackLoading = true;
    this.slackLoadingMessage = 'Loading Slack integration status...';
    
    const sub = this.organizationService.getSlackStatus(this.organization._id).subscribe({
      next: (response) => {
        this.slackIntegration = response.data?.slack || null;
        this.slackLoading = false;
      },
      error: (error) => {
        this.slackLoading = false;
      }
    });
    
    this.subscriptions.push(sub);
  }

  connectSlack(): void {
    if (!this.organization) return;
    
    this.slackLoading = true;
    this.slackLoadingMessage = 'Redirecting to Slack...';
    
    const sub = this.organizationService.initiateSlackIntegration(this.organization._id).subscribe({
      next: (response) => {
        // Redirect to Slack OAuth URL
        window.location.href = response.data.auth_url;
      },
      error: (error) => {
        this.slackLoading = false;
        this.slackLoadingMessage = '';
      }
    });
    
    this.subscriptions.push(sub);
  }

  getSlackStatusClass(): string {
    if (this.slackIntegration) {
      return this.slackIntegration.is_active ? 'connected' : 'inactive';
    }
    return 'disconnected';
  }

  getSlackStatusText(): string {
    if (this.slackIntegration) {
      return this.slackIntegration.is_active ? 'Connected' : 'Inactive';
    }
    return 'Not Connected';
  }

  configureSlackChannels(): void {
    if (!this.organization) return;
    
    this.showSlackChannelModal = true;
    this.channelsLoading = true;
    
    const sub = this.organizationService.getSlackChannels(this.organization._id).subscribe({
      next: (response) => {
        this.availableChannels = response.data.channels || [];
        this.selectedChannels = this.slackIntegration?.channels || [];
        this.channelsLoading = false;
      },
      error: (error) => {
        this.channelsLoading = false;
      }
    });
    
    this.subscriptions.push(sub);
  }

  closeSlackChannelModal(): void {
    this.showSlackChannelModal = false;
    this.availableChannels = [];
    this.selectedChannels = [];
  }

  isChannelSelected(channelId: string): boolean {
    return this.selectedChannels.some(channel => channel.channel_id === channelId);
  }

  toggleChannelSelection(channel: any): void {
    const isSelected = this.isChannelSelected(channel.id);
    
    if (isSelected) {
      this.selectedChannels = this.selectedChannels.filter(c => c.channel_id !== channel.id);
    } else {
      this.selectedChannels.push({
        channel_id: channel.id,
        channel_name: channel.name,
        is_default: false
      });
    }
  }

  setDefaultChannel(channelId: string): void {
    // Remove default from all channels
    this.selectedChannels.forEach(channel => {
      channel.is_default = false;
    });
    
    // Set the selected channel as default
    const channel = this.selectedChannels.find(c => c.channel_id === channelId);
    if (channel) {
      channel.is_default = true;
    }
  }

  removeChannel(channelId: string): void {
    this.selectedChannels = this.selectedChannels.filter(c => c.channel_id !== channelId);
  }

  saveSlackChannels(): void {
    if (!this.organization) return;
    
    this.savingChannels = true;
    
    const sub = this.organizationService.updateSlackChannels(this.organization._id, this.selectedChannels).subscribe({
      next: (response) => {
        this.slackIntegration.channels = response.data.channels;
        this.savingChannels = false;
        this.closeSlackChannelModal();
      },
      error: (error) => {
        this.savingChannels = false;
      }
    });
    
    this.subscriptions.push(sub);
  }

  testSlackIntegration(): void {
    if (!this.organization) return;
    
    this.slackLoading = true;
    this.slackLoadingMessage = 'Testing Slack integration...';
    
    const sub = this.organizationService.testSlackIntegration(this.organization._id).subscribe({
      next: (response) => {
        this.slackLoading = false;
        this.slackLoadingMessage = '';
        this.showMessage(`Slack integration test ${response.success ? 'passed' : 'failed'}: ${response.message}`);
      },
      error: (error) => {
        this.slackLoading = false;
        this.slackLoadingMessage = '';
        this.showMessage('Error testing Slack integration', true);
      }
    });
    
    this.subscriptions.push(sub);
  }

  // Custom Slack message methods
  openCustomSlackMessage(): void {
    this.showCustomSlackMessageModal = true;
    this.slackMessageType = null;
    this.customSlackMessage = '';
    this.selectedSlackChannel = '';
    this.customMessageError = null;
    this.pollQuestion = '';
    this.pollOptions = ['', ''];
    
    // Set default channel if only one is available
    if (this.slackIntegration?.channels && this.slackIntegration.channels.length === 1) {
      this.selectedSlackChannel = this.slackIntegration.channels[0].channel_id;
    }
  }

  closeCustomSlackMessageModal(): void {
    this.showCustomSlackMessageModal = false;
    this.slackMessageType = null;
    this.customSlackMessage = '';
    this.selectedSlackChannel = '';
    this.customMessageError = null;
    this.customMessageSuccess = null;
    this.sendingCustomMessage = false;
    this.creatingPoll = false;
    this.pollQuestion = '';
    this.pollOptions = ['', ''];
    this.showChannelDropdown = false;
  }

  selectSlackMessageType(type: 'message' | 'poll'): void {
    this.slackMessageType = type;
    this.customMessageError = null;
  }

  goBackToOptions(): void {
    this.slackMessageType = null;
    this.customMessageError = null;
    this.showChannelDropdown = false;
  }

  getMessagePreview(): string {
    if (!this.customSlackMessage.trim()) {
      return '<em>Your message will appear here...</em>';
    }
    
    // Add @everyone at the beginning
    const messageWithEveryone = `@everyone ${this.customSlackMessage}`;
    
    // Convert line breaks to HTML
    return messageWithEveryone.replace(/\n/g, '<br>');
  }

  sendCustomSlackMessage(): void {
    if (!this.customSlackMessage.trim() || !this.organization) {
      return;
    }

    // Only require channel selection if channels are available
    if (this.slackIntegration?.channels && this.slackIntegration.channels.length > 0 && !this.selectedSlackChannel) {
      return;
    }

    this.sendingCustomMessage = true;
    this.customMessageError = null;
    this.customMessageSuccess = null;

    // Add @everyone to the message
    const messageWithEveryone = `@everyone ${this.customSlackMessage}`;

    const sub = this.organizationService.sendCustomSlackMessage(this.organization._id, {
      channel_id: this.selectedSlackChannel,
      message: messageWithEveryone
    }).subscribe({
      next: (response) => {
        this.sendingCustomMessage = false;
        if (response.success) {
          this.customMessageSuccess = 'Message sent successfully to Slack!';
          setTimeout(() => {
            this.closeCustomSlackMessageModal();
          }, 1500);
        } else {
          this.customMessageError = response.message || 'Failed to send message';
        }
      },
      error: (error) => {
        this.sendingCustomMessage = false;
        this.customMessageError = 'Failed to send message. Please try again.';
      }
    });

    this.subscriptions.push(sub);
  }

  disconnectSlack(): void {
    if (!this.organization) return;
    
    this.showConfirmation('Are you sure you want to disconnect Slack integration? This will stop all task notifications.', () => this.performDisconnectSlack());
  }

  performDisconnectSlack(): void {
    if (!this.organization) return;
    
    this.slackLoading = true;
    this.slackLoadingMessage = 'Disconnecting Slack...';
    
    const sub = this.organizationService.disconnectSlack(this.organization._id).subscribe({
      next: (response) => {
        this.slackIntegration = null;
        this.slackLoading = false;
        this.slackLoadingMessage = '';
      },
      error: (error) => {
        this.slackLoading = false;
        this.slackLoadingMessage = '';
      }
    });
    
    this.subscriptions.push(sub);
  }

  // Poll creation methods
  addPollOption(): void {
    if (this.pollOptions.length < 10) {
      this.pollOptions.push('');
    }
  }

  removePollOption(index: number): void {
    if (this.pollOptions.length > 2) {
      this.pollOptions.splice(index, 1);
    }
  }

  updatePollOption(index: number, event: any): void {
    this.pollOptions[index] = event.target.value;
  }

  trackByIndex(index: number, item: any): number {
    return index;
  }

  // Channel dropdown methods
  onChannelDropdownClick(): void {
    this.showChannelDropdown = !this.showChannelDropdown;
  }

  onChannelDropdownBlur(): void {
    // Delay closing to allow click events to fire
    setTimeout(() => {
      this.showChannelDropdown = false;
    }, 150);
  }

  onChannelChange(channelId: string): void {
    this.selectedSlackChannel = channelId;
    this.showChannelDropdown = false;
  }

  getSelectedChannelName(): string {
    if (!this.selectedSlackChannel || !this.slackIntegration?.channels) {
      return '';
    }
    
    const channel = this.slackIntegration.channels.find((c: any) => c.channel_id === this.selectedSlackChannel);
    return channel ? `#${channel.channel_name}` : '';
  }

  // Organization size dropdown methods
  onSizeDropdownClick(): void {
    this.showSizeDropdown = !this.showSizeDropdown;
  }

  onSizeDropdownBlur(): void {
    // Delay closing to allow click events to fire
    setTimeout(() => {
      this.showSizeDropdown = false;
    }, 150);
  }

  onSizeChange(size: string): void {
    this.organizationForm.patchValue({ size: size });
    this.showSizeDropdown = false;
  }

  getSelectedSizeName(): string {
    const size = this.organizationForm.get('size')?.value;
    if (!size) return '';
    
    const sizeOptions = [
      { value: '1-10', label: '1-10 employees' },
      { value: '11-50', label: '11-50 employees' },
      { value: '51-200', label: '51-200 employees' },
      { value: '201-500', label: '201-500 employees' },
      { value: '500+', label: '500+ employees' }
    ];
    
    const option = sizeOptions.find(opt => opt.value === size);
    return option ? option.label : '';
  }

  isPollFormValid(): boolean {
    return this.pollQuestion.trim().length > 0 && 
           this.pollOptions.filter(option => option.trim().length > 0).length >= 2;
  }

  createSlackPoll(): void {
    if (!this.isPollFormValid() || !this.organization) {
      return;
    }

    this.creatingPoll = true;
    this.customMessageError = null;
    this.customMessageSuccess = null;

    // Filter out empty options
    const validOptions = this.pollOptions.filter(option => option.trim().length > 0);

    const pollData = {
      question: this.pollQuestion.trim(),
      options: validOptions,
      channel_id: this.selectedSlackChannel
    };

    const sub = this.organizationService.createSlackPoll(this.organization._id, pollData).subscribe({
      next: (response) => {
        this.creatingPoll = false;
        if (response.success) {
          this.customMessageSuccess = 'Poll created successfully in Slack!';
          setTimeout(() => {
            this.closeCustomSlackMessageModal();
          }, 1500);
        } else {
          this.customMessageError = response.message || 'Failed to create poll';
        }
      },
      error: (error) => {
        this.creatingPoll = false;
        this.customMessageError = 'Failed to create poll. Please try again.';
      }
    });

    this.subscriptions.push(sub);
  }
}