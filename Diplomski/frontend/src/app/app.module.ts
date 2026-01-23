import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';
import { DragDropModule } from '@angular/cdk/drag-drop';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { LoginComponent } from './components/login/login.component';
import { RegisterComponent } from './components/register/register.component';
import { AdminLoginComponent } from './components/admin-login/admin-login.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { AuthService } from './services/auth.service';
import { AdminDashboardComponent } from './components/admin-dashboard/admin-dashboard.component';
import { OrganizationSetupComponent } from './components/organization-setup/organization-setup.component';
import { AdminOrganizationsComponent } from './components/admin-organizations/admin-organizations.component';
import { AdminUsersComponent } from './components/admin-users/admin-users.component';
import { AdminPendingRequestsComponent } from './components/admin-pending-requests/admin-pending-requests.component';
import { ProfileComponent } from './components/profile/profile.component';
import { UserDashboardComponent } from './components/user-dashboard/user-dashboard.component';
import { UserProjectsComponent } from './components/user-projects/user-projects.component';
import { UserTasksComponent } from './components/user-tasks/user-tasks.component';
import { UserTeamsComponent } from './components/user-teams/user-teams.component';
import { SettingsComponent } from './components/settings/settings.component';
import { NotificationsPageComponent } from './components/notifications-page/notifications-page.component';
import { TaskDetailComponent } from './components/task-detail/task-detail.component';
import { GanttChartComponent } from './components/gantt-chart/gantt-chart.component';
import { ProjectDetailComponent } from './components/project-detail/project-detail.component';
import { OrganizationSettingsComponent } from './components/organization-settings/organization-settings.component';
import { ModalCreateTaskComponent } from './components/modal-create-task/modal-create-task.component';
import { ModalCreateProjectComponent } from './components/modal-create-project/modal-create-project.component';
import { ModalInviteUsersComponent } from './components/modal-invite-users/modal-invite-users.component';
import { ModalCreateOrganizationComponent } from './components/modal-create-organization/modal-create-organization.component';
import { GanttChartViewerComponent } from './components/gantt-chart-viewer/gantt-chart-viewer.component';
import { TaskTableComponent } from './components/task-table/task-table.component';
import { PriorityChartComponent } from './components/priority-chart/priority-chart.component';
import { PriorityChartPageComponent } from './components/priority-chart-page/priority-chart-page.component';
import { PlanningCanvasComponent } from './components/planning-canvas/planning-canvas.component';
import { AuthInterceptor } from './interceptors/auth.interceptor';
import { ModalTaskSettingsComponent } from './components/modal-task-settings/modal-task-settings.component';

@NgModule({
  declarations: [
    LoginComponent,
    RegisterComponent,
    AdminLoginComponent,
    DashboardComponent,
    AdminDashboardComponent,
    OrganizationSetupComponent,
    AdminOrganizationsComponent,
    AdminUsersComponent,
    AdminPendingRequestsComponent,
    ProfileComponent,
    UserDashboardComponent,
    UserProjectsComponent,
    UserTasksComponent,
    UserTeamsComponent,
    SettingsComponent,
    TaskDetailComponent,
    GanttChartComponent,
    ProjectDetailComponent,
    ModalCreateProjectComponent,
    ModalInviteUsersComponent,
    ModalCreateOrganizationComponent,
    TaskTableComponent,
    GanttChartViewerComponent,
    ModalCreateTaskComponent,
    PriorityChartComponent,
    PriorityChartPageComponent,
    ModalTaskSettingsComponent
  ],
  imports: [
    BrowserModule,
    CommonModule,
    AppRoutingModule,
    FormsModule,
    ReactiveFormsModule,
    HttpClientModule,
    DragDropModule,
    NotificationsPageComponent,
    OrganizationSettingsComponent,
    PlanningCanvasComponent
  ],
  providers: [
    AuthService,
    {
      provide: HTTP_INTERCEPTORS,
      useClass: AuthInterceptor,
      multi: true
    }
  ]
})
export class AppModule { }