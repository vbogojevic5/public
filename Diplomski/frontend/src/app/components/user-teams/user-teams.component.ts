import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { TeamService, Team, OrganizationMember } from '../../services/team.service';
import { OrganizationService, CreateInvitationRequest } from '../../services/organization.service';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-user-teams',
  templateUrl: './user-teams.component.html',
  styleUrls: ['./user-teams.component.css']
})
export class UserTeamsComponent implements OnInit {
  teams: Team[] = [];
  organizationMembers: OrganizationMember[] = [];
  selectedTeamIds: string[] = [];
  isEverybodySelected = true;
  filteredMembers: OrganizationMember[] = [];
  currentOrganization: any = null;
  loading = true;
  membersLoading = true;
  error: string | null = null;
  
  // Pagination
  currentPage = 1;
  itemsPerPage = 10;
  
  // User search
  userSearchTerm = '';
  
  // Modal state
  showCreateModal = false;
  createTeamLoading = false;
  showInviteModal = false;
  inviteLoading = false;
  inviteError: string | null = null;
  showTeamMembersModal = false;
  showInviteTeamModal = false;
  showEditTeamModal = false;
  updatingTeam = false;
  selectedTeam: Team | null = null;
  teamMembers: any[] = [];
  availableMembers: OrganizationMember[] = [];
  
  // Create team form data
  createTeamForm = {
    name: '',
    description: '',
    team_lead_id: ''
  };

  // Edit team form data
  editTeamForm = {
    name: '',
    description: ''
  };

  // Invite people form data
  inviteForm = {
    email: ''
  };

  // User permissions
  canInviteToOrganization = false;
  canCreateTeams = false;
  canKickUsers = false;
  isProcessing: { [key: string]: boolean } = {};
  currentUserId: string | null = null;

  // Custom messages
  customMessageSuccess: string | null = null;
  customMessageError: string | null = null;

  // Custom confirmation dialog
  showConfirmDialog = false;
  confirmMessage = '';
  confirmCallback: (() => void) | null = null;

  // Team lead dropdown
  showTeamLeadDropdown = false;
  selectedTeamLeadName = '';

  constructor(
    private teamService: TeamService,
    private organizationService: OrganizationService,
    private authService: AuthService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.currentUserId = this.authService.getCurrentUser()?._id || null;
    this.loadTeams();
    this.loadOrganizationMembers();
    this.loadCurrentOrganization();
    this.checkInvitePermissions();
    this.checkCreateTeamPermissions();
    this.checkKickUserPermissions();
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

  loadCurrentOrganization(): void {
    this.organizationService.getCurrentOrganization().subscribe({
      next: (response) => {
        if (response.success) {
          this.currentOrganization = response.data.organization;
        }
      },
      error: (error) => {
        // Handle error silently
      }
    });
  }

  loadTeams(): void {
    this.loading = true;
    this.error = null;

    this.teamService.getTeams().subscribe({
      next: (response) => {
        this.teams = response.data.teams;
        this.loading = false;
      },
      error: (error) => {
        this.error = 'Failed to load teams';
        this.loading = false;
      }
    });
  }

  loadOrganizationMembers(): void {
    this.membersLoading = true;

    this.teamService.getOrganizationMembers().subscribe({
      next: (response) => {
        this.organizationMembers = response.data.members;
        this.filteredMembers = response.data.members;
        this.membersLoading = false;
      },
      error: (error) => {
        this.membersLoading = false;
      }
    });
  }

  onEverybodyToggle(): void {
    this.isEverybodySelected = !this.isEverybodySelected;
    
    if (this.isEverybodySelected) {
      this.selectedTeamIds = [];
      this.filteredMembers = this.organizationMembers;
    } else {
      this.updateFilteredMembers();
    }
  }

  onTeamToggle(teamId: string): void {
    const index = this.selectedTeamIds.indexOf(teamId);
    
    if (index > -1) {
      this.selectedTeamIds.splice(index, 1);
    } else {
      this.selectedTeamIds.push(teamId);
    }
    
    if (this.selectedTeamIds.length > 0) {
      this.isEverybodySelected = false;
    } else {
      this.isEverybodySelected = true;
    }
    
    this.updateFilteredMembers();
  }

  isTeamSelected(teamId: string): boolean {
    return this.selectedTeamIds.includes(teamId);
  }

  updateFilteredMembers(): void {
    let members = this.organizationMembers;
    
    if (!this.isEverybodySelected && this.selectedTeamIds.length > 0) {
      const selectedTeamMemberIds = new Set<string>();
      
      this.selectedTeamIds.forEach(teamId => {
        const team = this.teams.find(t => t._id === teamId);
        if (team) {
          team.members.forEach(member => {
            const userId = typeof member.user_id === 'string' 
              ? member.user_id 
              : (member.user_id as any)?._id || (member.user_id as any)?.$oid;
            if (userId) {
              selectedTeamMemberIds.add(userId);
            }
          });
        }
      });
      
      members = this.organizationMembers.filter(member => 
        selectedTeamMemberIds.has(member._id)
      );
    }
    if (this.userSearchTerm.trim()) {
      const searchTerm = this.userSearchTerm.toLowerCase().trim();
      members = members.filter(member => 
        member.first_name.toLowerCase().includes(searchTerm) ||
        member.last_name.toLowerCase().includes(searchTerm) ||
        member.email.toLowerCase().includes(searchTerm) ||
        member.username.toLowerCase().includes(searchTerm)
      );
    }
    
    this.filteredMembers = members;
    this.currentPage = 1;
  }

  onUserSearch(): void {
    this.updateFilteredMembers();
  }

  getSelectedTeamsText(): string {
    if (this.isEverybodySelected) {
      return 'Everybody';
    }
    
    if (this.selectedTeamIds.length === 0) {
      return 'Everybody';
    }
    
    if (this.selectedTeamIds.length === 1) {
      const team = this.teams.find(t => t._id === this.selectedTeamIds[0]);
      return team ? team.name : 'Unknown Team';
    }
    
    return `${this.selectedTeamIds.length} teams`;
  }

  selectTeamOnly(teamId: string): void {
    // Select only this team and deselect "Everybody"
    this.selectedTeamIds = [teamId];
    this.isEverybodySelected = false;
    this.updateFilteredMembers();
  }

  getMemberRole(member: OrganizationMember): string {
    if (this.currentOrganization?.owner && this.currentOrganization.owner.user_id === member._id) {
      return 'Owner';
    }
    
    if (this.isEverybodySelected || this.selectedTeamIds.length === 0) {
      return 'Member';
    }
    
    for (const teamId of this.selectedTeamIds) {
      const team = this.teams.find(t => t._id === teamId);
      if (team) {
        const teamMember = team.members.find(m => {
          const userId = typeof m.user_id === 'string' 
            ? m.user_id 
            : (m.user_id as any)?._id || (m.user_id as any)?.$oid;
          return userId === member._id;
        });
        if (teamMember) {
          return teamMember.role;
        }
      }
    }
    
    return 'Member';
  }

  formatDate(dateString: string): string {
    return new Date(dateString).toLocaleDateString('en-GB');
  }

  getInitials(firstName: string, lastName: string): string {
    const first = typeof firstName === 'string' ? firstName : '';
    const last = typeof lastName === 'string' ? lastName : '';
    return `${first.charAt(0) || ''}${last.charAt(0) || ''}`.toUpperCase();
  }

  hasUserAvatar(user: any): boolean {
    if (!user || typeof user === 'string') return false;
    return !!(user.avatar_url);
  }

  getUserAvatarUrl(user: any): string | null {
    if (!user || typeof user === 'string') return null;
    return user.avatar_url || null;
  }

  getMemberInitials(memberData: any): string {
    if (typeof memberData === 'object' && memberData !== null) {
      if (memberData.first_name && memberData.last_name) {
        return this.getInitials(memberData.first_name, memberData.last_name);
      }
      if (memberData._id) {
        return memberData._id.charAt(0).toUpperCase();
      }
    }
    
    let userId: string;
    if (typeof memberData === 'string') {
      userId = memberData;
    } else if (typeof memberData === 'object' && memberData !== null) {
      userId = memberData._id || memberData.$oid;
    } else {
      return '?';
    }
    
    const member = this.organizationMembers.find(m => m._id === userId);
    if (member) {
      return this.getInitials(member.first_name, member.last_name);
    }
    
    return userId ? userId.charAt(0).toUpperCase() : '?';
  }

  getMemberDisplayName(member: any): string {
    return `${member.first_name} ${member.last_name}`;
  }

  isTeamLead(team: Team): boolean {
    if (!this.currentUserId || !team.team_lead_id) {
      return false;
    }
    
    const teamLeadId = typeof team.team_lead_id === 'string' 
      ? team.team_lead_id 
      : (team.team_lead_id as any)?._id || (team.team_lead_id as any)?.$oid;
    
    return teamLeadId === this.currentUserId;
  }

  isMemberInTeam(member: OrganizationMember, team: Team): boolean {
    return team.members.some(teamMember => {
      const userId = typeof teamMember.user_id === 'string' 
        ? teamMember.user_id 
        : (teamMember.user_id as any)?._id || (teamMember.user_id as any)?.$oid;
      return userId === member._id;
    });
  }
  getPaginatedMembers(): OrganizationMember[] {
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    const endIndex = startIndex + this.itemsPerPage;
    return this.filteredMembers.slice(startIndex, endIndex);
  }

  getTotalPages(): number {
    return Math.ceil(this.filteredMembers.length / this.itemsPerPage);
  }

  getPaginationStart(): number {
    return (this.currentPage - 1) * this.itemsPerPage + 1;
  }

  getPaginationEnd(): number {
    const end = this.currentPage * this.itemsPerPage;
    return Math.min(end, this.filteredMembers.length);
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.getTotalPages()) {
      this.currentPage = page;
    }
  }
  openCreateModal(): void {
    this.showCreateModal = true;
    this.resetCreateForm();
  }

  closeCreateModal(): void {
    this.showCreateModal = false;
    this.resetCreateForm();
  }

  openEditTeamModal(team: Team): void {
    this.selectedTeam = team;
    this.editTeamForm = {
      name: team.name,
      description: team.description || ''
    };
    this.showEditTeamModal = true;
  }

  closeEditTeamModal(): void {
    this.showEditTeamModal = false;
    this.selectedTeam = null;
    this.editTeamForm = {
      name: '',
      description: ''
    };
  }

  resetCreateForm(): void {
    this.createTeamForm = {
      name: '',
      description: '',
      team_lead_id: ''
    };
    this.selectedTeamLeadName = '';
    this.showTeamLeadDropdown = false;
  }

  createTeam(): void {
    if (!this.createTeamForm.name.trim() || !this.createTeamForm.team_lead_id) {
      return;
    }

    this.createTeamLoading = true;
    
    const teamData = {
      name: this.createTeamForm.name.trim(),
      description: this.createTeamForm.description.trim() || undefined,
      team_lead_id: this.createTeamForm.team_lead_id
    };

    this.teamService.createTeam(teamData).subscribe({
      next: (response) => {
        this.teams.unshift(response.data.team);
        this.closeCreateModal();
        this.createTeamLoading = false;
      },
      error: (error) => {
        this.createTeamLoading = false;
      }
    });
  }

  updateTeam(): void {
    if (!this.selectedTeam || !this.editTeamForm.name.trim()) {
      return;
    }

    this.updatingTeam = true;
    
    const updateData = {
      name: this.editTeamForm.name.trim(),
      description: this.editTeamForm.description.trim() || undefined
    };

    this.teamService.updateTeam(this.selectedTeam._id, updateData).subscribe({
      next: (response) => {
        // Update the team in the local array
        const teamIndex = this.teams.findIndex(t => t._id === this.selectedTeam!._id);
        if (teamIndex !== -1) {
          this.teams[teamIndex] = { ...this.teams[teamIndex], ...updateData };
        }
        
        this.closeEditTeamModal();
        this.updatingTeam = false;
        this.showMessage('Team updated successfully');
      },
      error: (error) => {
        this.updatingTeam = false;
        this.showMessage('Error updating team. Please try again.', true);
      }
    });
  }

  checkInvitePermissions(): void {
    this.canInviteToOrganization = this.organizationService.canInviteToOrganization();
  }

  checkCreateTeamPermissions(): void {
    this.canCreateTeams = this.organizationService.canInviteToOrganization();
  }

  checkKickUserPermissions(): void {
    this.canKickUsers = this.organizationService.canInviteToOrganization();
  }
  openInviteModal(): void {
    this.showInviteModal = true;
    this.resetInviteForm();
  }

  
  onInvited(email: string): void {
    this.closeInviteModal();
  }
  closeInviteModal(): void {
    this.showInviteModal = false;
    this.resetInviteForm();
  }

  openTeamMembersModal(team: Team): void {
    this.selectedTeam = team;
    this.teamMembers = [];
    
    team.members.forEach(teamMember => {
      const userId = typeof teamMember.user_id === 'string' 
        ? teamMember.user_id 
        : (teamMember.user_id as any)?._id || (teamMember.user_id as any)?.$oid;
      
      if (userId) {
        const member = this.organizationMembers.find(m => m._id === userId);
        if (member) {
          this.teamMembers.push({
            ...member,
            role: teamMember.role
          });
        }
      }
    });
    
    this.showTeamMembersModal = true;
  }
  closeTeamMembersModal(): void {
    this.showTeamMembersModal = false;
    this.selectedTeam = null;
    this.teamMembers = [];
  }

  openInviteTeamModal(team: Team): void {
    this.selectedTeam = team;
    this.availableMembers = this.organizationMembers.filter(member => 
      !this.isMemberInTeam(member, team)
    );
    this.showInviteTeamModal = true;
  }
  closeInviteTeamModal(): void {
    this.showInviteTeamModal = false;
    this.selectedTeam = null;
    this.availableMembers = [];
  }

  inviteMemberToTeam(member: OrganizationMember): void {
    if (!this.selectedTeam) return;

    this.isProcessing[member._id] = true;

    this.teamService.addMember(this.selectedTeam._id, member._id, 'member').subscribe({
      next: (response) => {
        this.isProcessing[member._id] = false;
        
        this.selectedTeam!.members.push({
          user_id: member._id,
          role: 'member',
          joined_at: new Date().toISOString()
        });
        
        this.availableMembers = this.availableMembers.filter(m => m._id !== member._id);
        
        const teamIndex = this.teams.findIndex(t => t._id === this.selectedTeam!._id);
        if (teamIndex !== -1) {
          this.teams[teamIndex] = { ...this.selectedTeam! };
        }
        
        this.showMessage(`${member.first_name} ${member.last_name} has been added to the team.`);
      },
      error: (error) => {
        this.isProcessing[member._id] = false;
        this.showMessage('Error adding member to team. Please try again.', true);
      }
    });
  }
  resetInviteForm(): void {
    this.inviteForm = {
      email: ''
    };
    this.inviteError = null;
  }

  sendInvitation(): void {
    if (!this.inviteForm.email.trim()) {
      return;
    }

    this.inviteLoading = true;
    this.inviteError = null;

    const invitationData: CreateInvitationRequest = {
      email: this.inviteForm.email.trim(),
      role: 'employee'
    };

    this.organizationService.createInvitation(invitationData).subscribe({
      next: (response) => {
        this.inviteLoading = false;
        
        if (response.success) {
          this.closeInviteModal();
        } else {
          this.inviteError = response.message || 'Failed to send invitation. Please try again.';
        }
      },
      error: (error) => {
        this.inviteLoading = false;
        this.inviteError = 'Failed to send invitation. Please try again.';
      }
    });
  }
  viewUserProfile(member: OrganizationMember): void {
    this.closeTeamMembersModal();
    this.closeInviteTeamModal();
    this.closeCreateModal();
    this.closeEditTeamModal();
    this.closeInviteModal();
    
    this.router.navigate(['/profile', member._id]);
  }
  kickUser(member: OrganizationMember): void {
    this.showConfirmation(`Are you sure you want to remove ${member.first_name} ${member.last_name} from the organization? This will remove them from all projects, teams, and tasks.`, () => this.performKickUser(member));
  }

  performKickUser(member: OrganizationMember): void {
    this.isProcessing[member._id] = true;

    this.organizationService.kickUser(member._id).subscribe({
      next: (response) => {
        this.isProcessing[member._id] = false;
        
        this.organizationMembers = this.organizationMembers.filter(m => m._id !== member._id);
        this.filteredMembers = this.filteredMembers.filter(m => m._id !== member._id);
        
        this.showMessage(`${member.first_name} ${member.last_name} has been removed from the organization.`);
      },
      error: (error) => {
        this.isProcessing[member._id] = false;
        this.showMessage('Error removing user from organization. Please try again.', true);
      }
    });
  }
  getSortedTeamMembers(): any[] {
    if (!this.teamMembers || this.teamMembers.length === 0) {
      return [];
    }

    return [...this.teamMembers].sort((a, b) => {
      if (a._id === this.currentUserId) return -1;
      if (b._id === this.currentUserId) return 1;
      
      if (a.role === 'lead' && b.role !== 'lead') return -1;
      if (b.role === 'lead' && a.role !== 'lead') return 1;
      
      const nameA = `${a.first_name} ${a.last_name}`.toLowerCase();
      const nameB = `${b.first_name} ${b.last_name}`.toLowerCase();
      return nameA.localeCompare(nameB);
    });
  }
  kickMemberFromTeam(member: any): void {
    if (!this.selectedTeam) return;

    this.showConfirmation(`Are you sure you want to remove ${member.first_name} ${member.last_name} from this team?`, () => this.performKickMemberFromTeam(member));
  }

  performKickMemberFromTeam(member: any): void {
    if (!this.selectedTeam) return;

    this.isProcessing[member._id] = true;

    this.teamService.removeMember(this.selectedTeam._id, member._id).subscribe({
      next: (response) => {
        this.isProcessing[member._id] = false;
        
        this.teamMembers = this.teamMembers.filter(m => m._id !== member._id);
        
        const teamIndex = this.teams.findIndex(t => t._id === this.selectedTeam!._id);
        if (teamIndex !== -1) {
          this.teams[teamIndex].members = this.teams[teamIndex].members.filter(
            teamMember => {
              const userId = typeof teamMember.user_id === 'string' 
                ? teamMember.user_id 
                : (teamMember.user_id as any)?._id || (teamMember.user_id as any)?.$oid;
              return userId !== member._id;
            }
          );
        }
        
        this.showMessage(`${member.first_name} ${member.last_name} has been removed from the team.`);
      },
      error: (error) => {
        this.isProcessing[member._id] = false;
        this.showMessage('Error removing member from team. Please try again.', true);
      }
    });
  }
  promoteToTeamLead(member: any): void {
    if (!this.selectedTeam) return;

    this.showConfirmation(`Are you sure you want to promote ${member.first_name} ${member.last_name} to team lead? This will remove your team lead status.`, () => this.performPromoteToTeamLead(member));
  }

  performPromoteToTeamLead(member: any): void {
    if (!this.selectedTeam) return;

    this.isProcessing[member._id] = true;

    this.teamService.setTeamLead(this.selectedTeam._id, member._id).subscribe({
      next: (response) => {
        this.isProcessing[member._id] = false;
        
        const teamIndex = this.teams.findIndex(t => t._id === this.selectedTeam!._id);
        if (teamIndex !== -1) {
          this.teams[teamIndex].team_lead_id = member._id;
          
          this.teams[teamIndex].members.forEach(teamMember => {
            const userId = typeof teamMember.user_id === 'string' 
              ? teamMember.user_id 
              : (teamMember.user_id as any)?._id || (teamMember.user_id as any)?.$oid;
            
            if (userId === member._id) {
              teamMember.role = 'lead';
            } else if (userId === this.currentUserId) {
              teamMember.role = 'member';
            }
          });
        }
        
        this.teamMembers.forEach(teamMember => {
          if (teamMember._id === member._id) {
            teamMember.role = 'lead';
          } else if (teamMember._id === this.currentUserId) {
            teamMember.role = 'member';
          }
        });
        
        this.showMessage(`${member.first_name} ${member.last_name} has been promoted to team lead. The page will refresh to update permissions.`);
        
        this.closeTeamMembersModal();
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      },
      error: (error) => {
        this.isProcessing[member._id] = false;
        this.showMessage('Error promoting member to team lead. Please try again.', true);
      }
    });
  }

  // Team lead dropdown methods
  toggleTeamLeadDropdown(): void {
    this.showTeamLeadDropdown = !this.showTeamLeadDropdown;
  }

  onTeamLeadDropdownBlur(): void {
    // Delay to allow click events to fire first
    setTimeout(() => {
      this.showTeamLeadDropdown = false;
    }, 150);
  }

  selectTeamLead(teamLeadId: string, teamLeadName: string): void {
    this.createTeamForm.team_lead_id = teamLeadId;
    this.selectedTeamLeadName = teamLeadName;
    this.showTeamLeadDropdown = false;
  }
}
