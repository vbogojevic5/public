import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LoginComponent } from './components/login/login.component';
import { RegisterComponent } from './components/register/register.component';
import { OrganizationSetupComponent } from './components/organization-setup/organization-setup.component';
import { AdminLoginComponent } from './components/admin-login/admin-login.component';
import { AdminDashboardComponent } from './components/admin-dashboard/admin-dashboard.component';
import { AdminOrganizationsComponent } from './components/admin-organizations/admin-organizations.component';
import { AdminUsersComponent } from './components/admin-users/admin-users.component';
import { AdminPendingRequestsComponent } from './components/admin-pending-requests/admin-pending-requests.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { UserDashboardComponent } from './components/user-dashboard/user-dashboard.component';
import { ProfileComponent } from './components/profile/profile.component';
import { NotificationsPageComponent } from './components/notifications-page/notifications-page.component';
import { SettingsComponent } from './components/settings/settings.component';
import { TaskDetailComponent } from './components/task-detail/task-detail.component';
import { OrganizationSettingsComponent } from './components/organization-settings/organization-settings.component';
import { ProjectDetailComponent } from './components/project-detail/project-detail.component';
import { PlanningCanvasComponent } from './components/planning-canvas/planning-canvas.component';

const routes: Routes = [
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'organization-setup', redirectTo: '/dashboard' },
  { path: 'admin/login', component: AdminLoginComponent },
  { path: 'admin/dashboard', component: AdminDashboardComponent },
  { path: 'admin/organizations', component: AdminOrganizationsComponent },
  { path: 'admin/users', component: AdminUsersComponent },
  { path: 'admin/pending-requests', component: AdminPendingRequestsComponent },
  { path: 'dashboard', component: UserDashboardComponent },
  { path: 'dashboard/projects', component: UserDashboardComponent },
  { path: 'dashboard/tasks', redirectTo: '/dashboard/tasks/table', pathMatch: 'full' },
  { path: 'dashboard/tasks/table', component: UserDashboardComponent },
  { path: 'dashboard/tasks/timeline', component: UserDashboardComponent },
  { path: 'dashboard/tasks/priority-chart', component: UserDashboardComponent },
  { path: 'dashboard/teams', component: UserDashboardComponent },
  { path: 'admin-dashboard', component: DashboardComponent },
  { path: 'profile', component: ProfileComponent },
  { path: 'profile/:userId', component: ProfileComponent },
  { path: 'notifications', component: NotificationsPageComponent },
  { path: 'settings', component: SettingsComponent },
  { path: 'organization-settings', component: OrganizationSettingsComponent },
  { path: 'project/:id', component: ProjectDetailComponent },
  { path: 'task/:id', component: TaskDetailComponent },
  { path: 'planning', component: PlanningCanvasComponent },
  { path: '**', redirectTo: '/login' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
