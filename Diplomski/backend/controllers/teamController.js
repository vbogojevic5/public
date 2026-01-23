const Team = require('../models/Team');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');
const notificationUtils = require('../utils/notificationUtils');

// Get all teams for an organization
const getTeams = async (req, res) => {
  try {
    const { active_organization_id, organizations } = req.user;
    const { 
      include_inactive = false, 
      page = 1, 
      limit = 10, 
      search = '' 
    } = req.query;

    // If no active organization is set, use the first organization the user belongs to
    let organizationId = active_organization_id;
    if (!organizationId && organizations && organizations.length > 0) {
      organizationId = organizations[0].organization_id;
    }

    if (!organizationId) {
      return res.status(400).json({
        success: false,
        message: 'No active organization found. Please select an organization first.'
      });
    }

    const query = { organization_id: organizationId };
    if (include_inactive !== 'true') {
      query.is_active = true;
    }

    // Add search filter
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const teams = await Team.find(query)
      .populate('manager_id', 'first_name last_name username email avatar_url')
      .populate('team_lead_id', 'first_name last_name username email avatar_url')
      .populate('members.user_id', 'first_name last_name username email position avatar_url')
      .sort({ created_at: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Team.countDocuments(query);

    res.json({
      success: true,
      data: {
        teams,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching teams',
      error: error.message
    });
  }
};

// Get single team
const getTeam = async (req, res) => {
  try {
    const { id } = req.params;
    const { active_organization_id, organizations } = req.user;

    let organizationId = active_organization_id;
    if (!organizationId && organizations && organizations.length > 0) {
      organizationId = organizations[0].organization_id;
    }

    const team = await Team.findById(id)
      .populate('manager_id', 'first_name last_name username email avatar_url')
      .populate('team_lead_id', 'first_name last_name username email avatar_url')
      .populate('members.user_id', 'first_name last_name username email position avatar_url');

    if (!team) {
      return res.status(404).json({
        success: false,
        message: 'Team not found'
      });
    }

    // Check if team belongs to user's organization
    if (team.organization_id.toString() !== organizationId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    res.json({
      success: true,
      data: { team }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching team',
      error: error.message
    });
  }
};

// Create new team
const createTeam = async (req, res) => {
  try {
    const { active_organization_id, organizations, user_id, type } = req.user;
    const {
      name,
      description,
      team_lead_id
    } = req.body;

    // If no active organization is set, use the first organization the user belongs to
    let organizationId = active_organization_id;
    if (!organizationId && organizations && organizations.length > 0) {
      organizationId = organizations[0].organization_id;
    }

    if (!organizationId) {
      return res.status(400).json({
        success: false,
        message: 'No active organization found. Please select an organization first.'
      });
    }

    // Check permissions (only managers can create teams)
    const userOrg = organizations.find(org => org.organization_id.toString() === organizationId.toString());
    if (!userOrg || !['owner', 'manager'].includes(userOrg.role) && type !== 'system_admin') {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions to create teams'
      });
    }

    // Validate team lead if provided
    if (team_lead_id) {
      const teamLead = await User.findById(team_lead_id);
      if (!teamLead || !teamLead.isMemberOfOrganization(organizationId)) {
        return res.status(400).json({
          success: false,
          message: 'Team lead must be a member of the organization'
        });
      }
    }

    const team = new Team({
      name,
      description,
      organization_id: organizationId,
      manager_id: user_id,
      team_lead_id: team_lead_id || null
    });

    await team.save();

    // Add team lead as member if specified
    if (team_lead_id) {
      await team.addMember(team_lead_id, 'lead');
    }

    // Populate the team for response
    await team.populate([
      { path: 'manager_id', select: 'first_name last_name username email avatar_url' },
      { path: 'team_lead_id', select: 'first_name last_name username email avatar_url' },
      { path: 'members.user_id', select: 'first_name last_name username email position avatar_url' }
    ]);

    // Log activity
    await ActivityLog.logActivity({
      organization_id: organizationId,
      user_id,
      action: 'team_created',
      entity_type: 'team',
      entity_id: team._id,
      entity_name: team.name
    });

    res.status(201).json({
      success: true,
      message: 'Team created successfully',
      data: { team }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating team',
      error: error.message
    });
  }
};

// Update team
const updateTeam = async (req, res) => {
  try {
    const { id } = req.params;
    const { active_organization_id, organizations, user_id, type } = req.user;
    const updates = req.body;

    let organizationId = active_organization_id;
    if (!organizationId && organizations && organizations.length > 0) {
      organizationId = organizations[0].organization_id;
    }

    const team = await Team.findById(id);
    if (!team) {
      return res.status(404).json({
        success: false,
        message: 'Team not found'
      });
    }

    // Check permissions
    const userOrg = organizations.find(org => org.organization_id.toString() === organizationId.toString());
    if (!team.isMember(user_id) && !['owner', 'manager'].includes(userOrg?.role) && type !== 'system_admin') {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions to update team'
      });
    }

    // Track changes for activity log
    const changes = {};
    const allowedUpdates = ['name', 'description'];
    
    allowedUpdates.forEach(field => {
      if (updates[field] !== undefined && updates[field] !== team[field]) {
        changes[field] = {
          from: team[field],
          to: updates[field]
        };
      }
    });

    // Update team
    Object.assign(team, updates);
    await team.save();

    // Populate for response
    await team.populate([
      { path: 'manager_id', select: 'first_name last_name username email' },
      { path: 'team_lead_id', select: 'first_name last_name username email' },
      { path: 'members.user_id', select: 'first_name last_name username email position' }
    ]);

    // Log activity
    if (Object.keys(changes).length > 0) {
      await ActivityLog.logActivity({
        organization_id: organizationId,
        user_id,
        action: 'team_updated',
        entity_type: 'team',
        entity_id: team._id,
        entity_name: team.name,
        changes
      });
    }

    res.json({
      success: true,
      message: 'Team updated successfully',
      data: { team }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating team',
      error: error.message
    });
  }
};

// Delete team
const deleteTeam = async (req, res) => {
  try {
    const { id } = req.params;
    const { active_organization_id, organizations, user_id, type } = req.user;

    let organizationId = active_organization_id;
    if (!organizationId && organizations && organizations.length > 0) {
      organizationId = organizations[0].organization_id;
    }

    const team = await Team.findById(id);
    if (!team) {
      return res.status(404).json({
        success: false,
        message: 'Team not found'
      });
    }

    // Check permissions (only managers can delete teams)
    const userOrg = organizations.find(org => org.organization_id.toString() === organizationId.toString());
    if (!['owner', 'manager'].includes(userOrg?.role) && type !== 'system_admin') {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions to delete team'
      });
    }

    // Soft delete
    team.is_active = false;
    await team.save();

    // Log activity
    await ActivityLog.logActivity({
      organization_id: organizationId,
      user_id,
      action: 'team_deleted',
      entity_type: 'team',
      entity_id: team._id,
      entity_name: team.name
    });

    res.json({
      success: true,
      message: 'Team deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting team',
      error: error.message
    });
  }
};

// Add member to team
const addMember = async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id: memberId, role = 'member' } = req.body;
    const { active_organization_id, organizations, user_id, type } = req.user;

    let organizationId = active_organization_id;
    if (!organizationId && organizations && organizations.length > 0) {
      organizationId = organizations[0].organization_id;
    }

    const team = await Team.findById(id);
    if (!team) {
      return res.status(404).json({
        success: false,
        message: 'Team not found'
      });
    }

    // Check permissions
    const userOrg = organizations.find(org => org.organization_id.toString() === organizationId.toString());
    if (!['owner', 'manager'].includes(userOrg?.role) && type !== 'system_admin') {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions to add members'
      });
    }

    // Validate member exists and belongs to organization
    const member = await User.findById(memberId);
    if (!member || !member.isMemberOfOrganization(organizationId)) {
      return res.status(400).json({
        success: false,
        message: 'User must be a member of the organization'
      });
    }

    await team.addMember(memberId, role);

    // Log activity
    await ActivityLog.logActivity({
      organization_id: organizationId,
      user_id,
      action: 'team_member_added',
      entity_type: 'team',
      entity_id: team._id,
      entity_name: team.name,
      metadata: { memberId, role }
    });

    // Create notification
    await notificationUtils.createNotificationIfEnabled({
      user_id: memberId,
      type: 'member_added',
      title: 'Added to Team',
      message: `You have been added to team: ${team.name}`,
      related_entity: { type: 'organization', id: team.organization_id },
      metadata: {
        team_id: team._id,
        team_name: team.name,
        organization_id: team.organization_id,
        added_by: user_id
      }
    });

    res.json({
      success: true,
      message: 'Member added successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error adding member',
      error: error.message
    });
  }
};

// Remove member from team
const removeMember = async (req, res) => {
  try {
    const { id, memberId } = req.params;
    const { active_organization_id, organizations, user_id, type } = req.user;

    let organizationId = active_organization_id;
    if (!organizationId && organizations && organizations.length > 0) {
      organizationId = organizations[0].organization_id;
    }

    const team = await Team.findById(id);
    if (!team) {
      return res.status(404).json({
        success: false,
        message: 'Team not found'
      });
    }

    // Check permissions - allow owners, managers, and current team leads
    const userOrg = organizations.find(org => org.organization_id.toString() === organizationId.toString());
    const isCurrentTeamLead = team.team_lead_id && team.team_lead_id.toString() === user_id.toString();
    
    if (!['owner', 'manager'].includes(userOrg?.role) && type !== 'system_admin' && !isCurrentTeamLead) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions to remove members'
      });
    }

    await team.removeMember(memberId);

    // Log activity
    await ActivityLog.logActivity({
      organization_id: organizationId,
      user_id,
      action: 'team_member_removed',
      entity_type: 'team',
      entity_id: team._id,
      entity_name: team.name,
      metadata: { memberId }
    });

    // Create notification for the removed member
    await notificationUtils.createNotificationIfEnabled({
      user_id: memberId,
      type: 'member_removed',
      title: 'Removed from Team',
      message: `You have been removed from team: ${team.name}`,
      related_entity: { type: 'organization', id: team.organization_id },
      metadata: {
        team_id: team._id,
        team_name: team.name,
        organization_id: team.organization_id,
        removed_by: user_id
      }
    });

    res.json({
      success: true,
      message: 'Member removed successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error removing member',
      error: error.message
    });
  }
};

// Set team lead
const setTeamLead = async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id: teamLeadId } = req.body;
    const { active_organization_id, organizations, user_id, type } = req.user;

    let organizationId = active_organization_id;
    if (!organizationId && organizations && organizations.length > 0) {
      organizationId = organizations[0].organization_id;
    }

    const team = await Team.findById(id);
    if (!team) {
      return res.status(404).json({
        success: false,
        message: 'Team not found'
      });
    }

    // Check permissions - allow owners, managers, and current team leads
    const userOrg = organizations.find(org => org.organization_id.toString() === organizationId.toString());
    const isCurrentTeamLead = team.team_lead_id && team.team_lead_id.toString() === user_id.toString();
    
    if (!['owner', 'manager'].includes(userOrg?.role) && type !== 'system_admin' && !isCurrentTeamLead) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions to set team lead'
      });
    }

    await team.setTeamLead(teamLeadId);

    // Create notification for the new team lead
    await notificationUtils.createNotificationIfEnabled({
      user_id: teamLeadId,
      type: 'role_changed',
      title: 'Promoted to Team Lead',
      message: `You have been promoted to team lead of team: ${team.name}`,
      related_entity: { type: 'organization', id: team.organization_id },
      metadata: {
        team_id: team._id,
        team_name: team.name,
        organization_id: team.organization_id,
        old_role: team.team_lead_id ? 'member' : 'none',
        new_role: 'team_lead',
        changed_by: user_id
      }
    });

    // Create notification for the previous team lead (if different from current user)
    if (team.team_lead_id && team.team_lead_id.toString() !== user_id.toString()) {
      await notificationUtils.createNotificationIfEnabled({
        user_id: team.team_lead_id,
        type: 'role_changed',
        title: 'Role Changed',
        message: `Your role in team "${team.name}" has been changed from team lead to member`,
        related_entity: { type: 'organization', id: team.organization_id },
        metadata: {
          team_id: team._id,
          team_name: team.name,
          organization_id: team.organization_id,
          old_role: 'team_lead',
          new_role: 'member',
          changed_by: user_id
        }
      });
    }

    res.json({
      success: true,
      message: 'Team lead set successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error setting team lead',
      error: error.message
    });
  }
};

// Get organization members (for team management)
const getOrganizationMembers = async (req, res) => {
  try {
    const { active_organization_id, organizations } = req.user;
    const { team_id } = req.query;

    // If no active organization is set, use the first organization the user belongs to
    let organizationId = active_organization_id;
    if (!organizationId && organizations && organizations.length > 0) {
      organizationId = organizations[0].organization_id;
    }

    if (!organizationId) {
      return res.status(400).json({
        success: false,
        message: 'No active organization found. Please select an organization first.'
      });
    }

    // Get all users in the organization
    const users = await User.find({
      'organizations.organization_id': organizationId,
      is_active: true
    }).select('first_name last_name username email position department avatar_url');

    let teamMembers = [];
    if (team_id) {
      const team = await Team.findById(team_id);
      if (team) {
        teamMembers = team.members.map(member => member.user_id.toString());
      }
    }

    // Add team membership info to each user
    const membersWithTeamInfo = users.map(user => ({
      ...user.toObject(),
      is_team_member: teamMembers.includes(user._id.toString())
    }));

    res.json({
      success: true,
      data: { members: membersWithTeamInfo }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching organization members',
      error: error.message
    });
  }
};

module.exports = {
  getTeams,
  getTeam,
  createTeam,
  updateTeam,
  deleteTeam,
  addMember,
  removeMember,
  setTeamLead,
  getOrganizationMembers
};
