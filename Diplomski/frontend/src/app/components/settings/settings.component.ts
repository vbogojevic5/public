import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserService, UserSettings } from '../../services/user.service';

interface NotificationSetting {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  category: 'tasks' | 'projects' | 'teams' | 'system' | 'general';
}

@Component({
  selector: 'app-settings',
  standalone: false,
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.css']
})
export class SettingsComponent implements OnInit {
  userSettings: UserSettings | null = null;
  notificationSettings: NotificationSetting[] = [
    // Task-related notifications
    {
      id: 'task_assigned',
      name: 'Task Assigned',
      description: 'Get notified when a task is assigned to you',
      enabled: true,
      category: 'tasks'
    },
    {
      id: 'task_completed',
      name: 'Task Completed',
      description: 'Get notified when a task is marked as completed',
      enabled: true,
      category: 'tasks'
    },
    {
      id: 'task_overdue',
      name: 'Task Overdue',
      description: 'Get notified when a task becomes overdue',
      enabled: true,
      category: 'tasks'
    },
    {
      id: 'task_due_soon',
      name: 'Task Due Soon',
      description: 'Get notified when a task is due soon',
      enabled: true,
      category: 'tasks'
    },
    {
      id: 'priority_change',
      name: 'Priority Changes',
      description: 'Get notified when task priority changes',
      enabled: false,
      category: 'tasks'
    },
    {
      id: 'due_date_change',
      name: 'Due Date Changes',
      description: 'Get notified when task due dates change',
      enabled: true,
      category: 'tasks'
    },

    // Team-related notifications
    {
      id: 'member_added',
      name: 'Member Added',
      description: 'Get notified when new members are added to teams',
      enabled: true,
      category: 'teams'
    },
    {
      id: 'member_removed',
      name: 'Member Removed',
      description: 'Get notified when members are removed from teams',
      enabled: true,
      category: 'teams'
    },
    {
      id: 'role_changed',
      name: 'Role Changes',
      description: 'Get notified when your role changes in teams or organizations',
      enabled: true,
      category: 'teams'
    },
    {
      id: 'organization_invitation',
      name: 'Organization Invitations',
      description: 'Get notified when invited to an organization',
      enabled: true,
      category: 'teams'
    },
    {
      id: 'invitation_accepted',
      name: 'Invitation Accepted',
      description: 'Get notified when someone accepts your invitation',
      enabled: true,
      category: 'teams'
    },
    {
      id: 'invitation_declined',
      name: 'Invitation Declined',
      description: 'Get notified when someone declines your invitation',
      enabled: true,
      category: 'teams'
    },

    // Comment-related notifications
    {
      id: 'comment_mention',
      name: 'Comment Mentions',
      description: 'Get notified when mentioned in comments',
      enabled: true,
      category: 'general'
    },
    {
      id: 'comment_added',
      name: 'New Comments',
      description: 'Get notified when new comments are added to tasks you are assigned to',
      enabled: false,
      category: 'general'
    },

    // System notifications
    {
      id: 'system_announcement',
      name: 'System Announcements',
      description: 'Get notified about system announcements',
      enabled: true,
      category: 'system'
    },
    {
      id: 'maintenance_notice',
      name: 'Maintenance Notices',
      description: 'Get notified about scheduled maintenance',
      enabled: true,
      category: 'system'
    }
  ];

  constructor(private userService: UserService) { }

  ngOnInit(): void {
    this.loadUserSettings();
  }

  loadUserSettings(): void {
    this.userService.getUserProfile().subscribe({
      next: (response) => {
        if (response.success && response.data.user.settings) {
          this.userSettings = response.data.user.settings;
          this.syncNotificationSettings();
        }
      },
      error: (error) => {
        console.error('Error loading user settings:', error);
      }
    });
  }

  syncNotificationSettings(): void {
    if (!this.userSettings?.notifications) return;

    this.notificationSettings.forEach(setting => {
      const userSetting = this.userSettings!.notifications[setting.id as keyof typeof this.userSettings.notifications];
      if (userSetting !== undefined) {
        setting.enabled = userSetting;
      }
    });
  }

  toggleSetting(settingId: string): void {
    const setting = this.notificationSettings.find(s => s.id === settingId);
    if (setting) {
      setting.enabled = !setting.enabled;
      this.saveSettings();
    }
  }

  toggleCategory(category: string): void {
    const categorySettings = this.notificationSettings.filter(s => s.category === category);
    const allEnabled = categorySettings.every(s => s.enabled);
    
    categorySettings.forEach(setting => {
      setting.enabled = !allEnabled;
    });
    
    this.saveSettings();
  }

  isCategoryEnabled(category: string): boolean {
    const categorySettings = this.notificationSettings.filter(s => s.category === category);
    return categorySettings.every(s => s.enabled);
  }

  isCategoryPartiallyEnabled(category: string): boolean {
    const categorySettings = this.notificationSettings.filter(s => s.category === category);
    const enabledCount = categorySettings.filter(s => s.enabled).length;
    return enabledCount > 0 && enabledCount < categorySettings.length;
  }

  getCategorySettings(category: string): NotificationSetting[] {
    return this.notificationSettings.filter(s => s.category === category);
  }

  getCategoryName(category: string): string {
    const categoryNames: { [key: string]: string } = {
      'tasks': 'Task Notifications',
      'projects': 'Project Notifications',
      'teams': 'Team Notifications',
      'general': 'General Notifications',
      'system': 'System Notifications'
    };
    return categoryNames[category] || category;
  }

  private saveSettings(): void {
    if (!this.userSettings) return;

    // Create notification settings object from current state
    const notificationSettings: any = {};
    this.notificationSettings.forEach(setting => {
      notificationSettings[setting.id] = setting.enabled;
    });

    // Update user settings
    this.userService.updateSettings({
      notifications: notificationSettings
    }).subscribe({
      next: (response) => {
        if (response.success) {
          this.userSettings = response.data.settings;
          console.log('Settings saved successfully');
        }
      },
      error: (error) => {
        console.error('Error saving settings:', error);
        // Revert the change on error
        this.loadUserSettings();
      }
    });
  }

  resetToDefaults(): void {
    this.notificationSettings.forEach(setting => {
      // Reset to default values (most important notifications enabled by default)
      const defaultEnabled = [
        'task_assigned', 'task_completed', 'task_overdue', 'task_due_soon',
        'project_invite', 'project_created', 'project_completed',
        'member_added', 'member_removed', 'organization_invitation',
        'comment_mention', 'system_announcement', 'maintenance_notice'
      ];
      setting.enabled = defaultEnabled.includes(setting.id);
    });
    this.saveSettings();
  }
}