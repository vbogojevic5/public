import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService, User } from '../../services/auth.service';
import { Observable } from 'rxjs';

interface NavItem {
  label: string;
  icon: string;
  route: string;
  roles?: string[];
  subItems?: NavItem[];
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css']
})
export class SidebarComponent implements OnInit {
  currentUser$: Observable<User | null>;
  
  settingsItem: NavItem = {
    label: 'Settings',
    icon: 'fa-solid fa-cog',
    route: '/settings',
    roles: ['system_admin', 'owner', 'manager', 'employee', 'no_organization']
  };

  organizationSettingsItem: NavItem = {
    label: 'Organization Settings',
    icon: 'fa-solid fa-building',
    route: '/organization-settings',
    roles: ['owner']
  };
  
  navItems: NavItem[] = [
    {
      label: 'Dashboard',
      icon: 'fa-solid fa-chart-pie',
      route: '/dashboard',
      roles: ['owner', 'manager', 'employee', 'no_organization']
    },
    {
      label: 'Projects',
      icon: 'fa-solid fa-folder',
      route: '/dashboard/projects',
      roles: ['owner', 'manager', 'employee']
    },
    {
      label: 'Tasks',
      icon: 'fa-solid fa-tasks',
      route: '/dashboard/tasks',
      roles: ['owner', 'manager', 'employee'],
      subItems: [
        {
          label: 'Table',
          icon: 'fa-solid fa-list',
          route: '/dashboard/tasks/table',
          roles: ['owner', 'manager', 'employee']
        },
        {
          label: 'Timeline',
          icon: 'fa-solid fa-chart-gantt',
          route: '/dashboard/tasks/timeline',
          roles: ['owner', 'manager', 'employee']
        },
        {
          label: 'Task Analytics',
          icon: 'fa-solid fa-chart-bar',
          route: '/dashboard/tasks/priority-chart',
          roles: ['owner', 'manager', 'employee']
        }
      ]
    },
    {
      label: 'Teams',
      icon: 'fa-solid fa-users',
      route: '/dashboard/teams',
      roles: ['owner', 'manager', 'employee']
    },
    {
      label: 'Planning Canvas',
      icon: 'fa-solid fa-project-diagram',
      route: '/planning',
      roles: ['owner', 'manager', 'employee']
    },
    {
      label: 'Dashboard',
      icon: 'fa-solid fa-chart-pie',
      route: '/admin/dashboard',
      roles: ['system_admin']
    },
    {
      label: 'Organizations',
      icon: 'fa-solid fa-building',
      route: '/admin/organizations',
      roles: ['system_admin']
    },
    {
      label: 'Users',
      icon: 'fa-solid fa-user',
      route: '/admin/users',
      roles: ['system_admin']
    },
    {
      label: 'Pending Requests',
      icon: 'fa-solid fa-clock',
      route: '/admin/pending-requests',
      roles: ['system_admin']
    }
  ];

  constructor(private authService: AuthService) {
    this.currentUser$ = this.authService.currentUser$;
  }

  ngOnInit(): void {
    // Component initialization
  }

  canAccessItem(item: NavItem, user: User | null): boolean {
    if (!user) return false;
    if (!item.roles) return true;
    
    // Check system admin type - only show admin-specific items
    if (user.type === 'system_admin') {
      return item.roles.includes('system_admin');
    }
    
    // Check if user has no organizations
    if (!user.organizations || user.organizations.length === 0) {
      return item.roles.includes('no_organization');
    }
    
    // Check organization roles for regular users
    if (user.organizations && user.organizations.length > 0) {
      const userRoles = user.organizations.map((org: any) => org.role);
      return item.roles.some(role => userRoles.includes(role as 'owner' | 'manager' | 'employee'));
    }
    
    return false;
  }

  canAccessSettings(user: User | null): boolean {
    return this.canAccessItem(this.settingsItem, user);
  }

  getSettingsItem(user: User | null): NavItem {
    if (!user) return this.settingsItem;
    
    // Check if user is owner of any organization
    if (user.organizations) {
      const hasOwnerRole = user.organizations.some((org: any) => org.role === 'owner');
      if (hasOwnerRole) {
        return this.organizationSettingsItem;
      }
    }
    
    return this.settingsItem;
  }
}
