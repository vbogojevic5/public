const Organization = require('../models/Organization');
const User = require('../models/User');
const Task = require('../models/Task');
const Project = require('../models/Project');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');
const notificationUtils = require('../utils/notificationUtils');
const supabaseService = require('../services/supabaseService');
const multer = require('multer');

// Configure multer for memory storage
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

const createOrganization = async (req, res) => {
  try {
    const { name, description, industry, size, website, address } = req.body;
    const createdById = req.user.user_id;

    // Get user details for owner object
    const user = await User.findById(createdById);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const organization = new Organization({
      name,
      description,
      industry,
      size,
      website,
      address,
      created_by: createdById,
      owner: {
        user_id: createdById,
        username: user.username,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name
      },
      approved: false
    });

    await organization.save();

    // Add user as owner of the organization (this will also update member count)
    await user.addToOrganization(organization._id, 'owner', true);

    // Set this organization as the user's active organization
    user.settings = user.settings || {};
    user.settings.active_organization_id = organization._id;
    await user.save();

    res.status(201).json({
      success: true,
      message: 'Organization created successfully. Waiting for admin approval.',
      data: { organization }
    });

  } catch (error) {
    console.error('Create organization error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

const getAllOrganizations = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', approved = '' } = req.query;
    
    const query = {};
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { industry: { $regex: search, $options: 'i' } }
      ];
    }
    
    if (approved !== '') {
      query.approved = approved === 'true';
    }

    const organizations = await Organization.find(query)
      .populate('created_by', 'first_name last_name email')
      .sort({ created_at: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Organization.countDocuments(query);

    res.json({
      success: true,
      data: {
        organizations,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total
        }
      }
    });

  } catch (error) {
    console.error('Get organizations error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

const getApprovedOrganizations = async (req, res) => {
  try {
    const organizations = await Organization.find({ approved: true })
      .select('name description industry size')
      .sort({ name: 1 });

    res.json({
      success: true,
      data: { organizations }
    });

  } catch (error) {
    console.error('Get approved organizations error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

const approveOrganization = async (req, res) => {
  try {
    const { organizationId } = req.params;

    const organization = await Organization.findByIdAndUpdate(
      organizationId,
      { approved: true },
      { new: true }
    ).populate('created_by');

    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found'
      });
    }

    // Organization approved - no user status changes needed

    res.json({
      success: true,
      message: 'Organization approved successfully'
    });

  } catch (error) {
    console.error('Approve organization error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

const rejectOrganization = async (req, res) => {
  try {
    const { organizationId } = req.params;

    const organization = await Organization.findByIdAndUpdate(
      organizationId,
      { approved: false },
      { new: true }
    ).populate('created_by');

    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found'
      });
    }

    // Organization rejected - no user status changes needed

    res.json({
      success: true,
      message: 'Organization rejected successfully'
    });

  } catch (error) {
    console.error('Reject organization error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Get all organizations for admin (with pagination and search)
const getAllOrganizationsAdmin = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', status = '' } = req.query;
    
    const query = {};
    
    // Add search filter
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { industry: { $regex: search, $options: 'i' } }
      ];
    }
    
    // Add status filter
    if (status) {
      query.approved = status === 'approved';
    }

    const organizations = await Organization.find(query)
      .populate('created_by', 'first_name last_name email')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Organization.countDocuments(query);

    // Transform organizations to match frontend expectations
    const transformedOrganizations = organizations.map(org => ({
      _id: org._id,
      name: org.name,
      industry: org.industry,
      size: org.size,
      memberCount: org.member_count || 0, // Use existing member_count from database
      status: org.approved ? 'approved' : 'pending',
      owner: {
        user_id: org.created_by._id,
        username: org.created_by.username || '',
        email: org.created_by.email,
        first_name: org.created_by.first_name,
        last_name: org.created_by.last_name
      },
      created_at: org.created_at || org.createdAt // Use created_at field from database
    }));

    res.json({
      success: true,
      data: {
        organizations: transformedOrganizations,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total
        }
      }
    });

  } catch (error) {
    console.error('Get all organizations admin error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Get pending organizations for admin
const getPendingOrganizations = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const organizations = await Organization.find({ approved: false })
      .populate('created_by', 'first_name last_name email')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Organization.countDocuments({ approved: false });

    // Transform organizations to match frontend expectations
    const transformedOrganizations = organizations.map(org => ({
      _id: org._id,
      name: org.name,
      industry: org.industry,
      size: org.size,
      status: 'pending',
      owner: {
        user_id: org.created_by._id,
        username: org.created_by.username || '',
        email: org.created_by.email,
        first_name: org.created_by.first_name,
        last_name: org.created_by.last_name
      },
      created_at: org.createdAt
    }));

    res.json({
      success: true,
      data: {
        organizations: transformedOrganizations,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total
        }
      }
    });

  } catch (error) {
    console.error('Get pending organizations error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

const getOrganizationById = async (req, res) => {
  try {
    const { organizationId } = req.params;

    const organization = await Organization.findById(organizationId)
      .populate('created_by', 'first_name last_name email');

    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found'
      });
    }

    res.json({
      success: true,
      data: {
        organization: {
          _id: organization._id,
          name: organization.name,
          description: organization.description,
          industry: organization.industry,
          size: organization.size,
          website: organization.website,
          address: organization.address,
          approved: organization.approved,
          task_types: organization.task_types || [],
          integrations: organization.integrations || {},
          avatar_url: organization.avatar_url,
          created_by: organization.created_by,
          createdAt: organization.createdAt,
          updatedAt: organization.updatedAt
        }
      }
    });

  } catch (error) {
    console.error('Get organization by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

const getUserOrganizations = async (req, res) => {
  try {
    const userId = req.user.user_id;
    
    // Get organizations where user is a member
    const user = await User.findById(userId).populate('organizations.organization_id');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Extract organization data with user's role
    const organizations = user.organizations.map(membership => ({
      _id: membership.organization_id._id,
      name: membership.organization_id.name,
      description: membership.organization_id.description,
      industry: membership.organization_id.industry,
      size: membership.organization_id.size,
      approved: membership.organization_id.approved,
      role: membership.role,
      joined_at: membership.joined_at,
      created_at: membership.organization_id.createdAt,
      updated_at: membership.organization_id.updatedAt
    }));

    res.json({
      success: true,
      data: organizations
    });

  } catch (error) {
    console.error('Get user organizations error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

const kickUser = async (req, res) => {
  try {
    const { userId } = req.body;
    const kickerId = req.user.user_id;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }

    // Get the user being kicked
    const userToKick = await User.findById(userId);
    if (!userToKick) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Get the kicker's user info
    const kicker = await User.findById(kickerId);
    if (!kicker) {
      return res.status(404).json({
        success: false,
        message: 'Kicker not found'
      });
    }

    // Find the organization where both users are members
    const kickerMembership = kicker.organizations.find(org => 
      userToKick.organizations.some(userOrg => 
        userOrg.organization_id.toString() === org.organization_id.toString()
      )
    );

    if (!kickerMembership) {
      return res.status(404).json({
        success: false,
        message: 'No shared organization found'
      });
    }

    // Check if kicker has permission (owner or manager)
    if (!['owner', 'manager'].includes(kickerMembership.role)) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions to kick users'
      });
    }

    // Check if user being kicked is the owner
    const userMembership = userToKick.organizations.find(org => 
      org.organization_id.toString() === kickerMembership.organization_id.toString()
    );

    if (userMembership && userMembership.role === 'owner') {
      return res.status(403).json({
        success: false,
        message: 'Cannot kick the organization owner'
      });
    }

    // Remove user from the organization
    await userToKick.removeFromOrganization(kickerMembership.organization_id);

    // Get all projects in this organization
    const Project = require('../models/Project');
    const projects = await Project.find({ organization_id: kickerMembership.organization_id });
    
    // Get all project IDs for task cleanup
    const projectIds = projects.map(p => p._id);
    
    // Get all teams in this organization for proper cleanup
    const Team = require('../models/Team');
    const teams = await Team.find({ organization_id: kickerMembership.organization_id });
    
    // Handle team cleanup before removing from projects
    for (const team of teams) {
      const wasTeamLead = team.team_lead_id && team.team_lead_id.toString() === userId;
      
      // Remove user from team
      await team.removeMember(userId);
      
      // If the removed user was team lead, reassign or delete team
      if (wasTeamLead) {
        if (team.members.length > 0) {
          // Reassign team lead to the first remaining member
          const newTeamLead = team.members[0];
          await team.setTeamLead(newTeamLead.user_id);
          
          // Notify the new team lead
          await notificationUtils.createNotificationIfEnabled({
            user_id: newTeamLead.user_id,
            type: 'role_changed',
            title: 'Promoted to Team Lead',
            message: `You have been automatically promoted to team lead for: ${team.name} (previous team lead was removed from organization)`,
            related_entity: { type: 'organization', id: kickerMembership.organization_id },
            metadata: {
              team_id: team._id,
              team_name: team.name,
              organization_id: kickerMembership.organization_id,
              old_role: 'member',
              new_role: 'team_lead',
              reason: 'previous_team_lead_removed'
            }
          });
          
          // Log the team lead change
          const ActivityLog = require('../models/ActivityLog');
          await ActivityLog.logActivity({
            organization_id: kickerMembership.organization_id,
            user_id: kickerId,
            action: 'role_changed',
            entity_type: 'team',
            entity_id: team._id,
            entity_name: team.name,
            metadata: { 
              previous_lead: userId, 
              new_lead: newTeamLead.user_id,
              reason: 'Previous team lead removed from organization'
            }
          });
        } else {
          // No members left, delete the team
          team.is_active = false;
          await team.save();
          
          // Log team deletion
          const ActivityLog = require('../models/ActivityLog');
          await ActivityLog.logActivity({
            organization_id: kickerMembership.organization_id,
            user_id: kickerId,
            action: 'deleted',
            entity_type: 'team',
            entity_id: team._id,
            entity_name: team.name,
            metadata: { reason: 'No members remaining after user removal' }
          });
        }
      }
    }

    // Remove user from all projects in this organization
    await Project.updateMany(
      { organization_id: kickerMembership.organization_id },
      { $pull: { assignees: userId } }
    );

    // Remove user from all tasks in this organization
    const Task = require('../models/Task');
    
    // Unassign user from all tasks where they are assigned
    await Task.updateMany(
      { 
        project_id: { $in: projectIds },
        assigned_to: userId 
      },
      { $unset: { assigned_to: 1 } }
    );

    // Remove user from task watchers/observers if that field exists
    await Task.updateMany(
      { 
        project_id: { $in: projectIds },
        watchers: userId 
      },
      { $pull: { watchers: userId } }
    );

    // Remove user from task comments if they exist
    await Task.updateMany(
      { 
        project_id: { $in: projectIds },
        'comments.user_id': userId 
      },
      { $pull: { comments: { user_id: userId } } }
    );

    // Remove user from any notifications related to this organization
    const Notification = require('../models/Notification');
    await Notification.deleteMany({
      user_id: userId,
      organization_id: kickerMembership.organization_id
    });

    // Remove user from any activity logs related to this organization
    const ActivityLog = require('../models/ActivityLog');
    await ActivityLog.deleteMany({
      user_id: userId,
      organization_id: kickerMembership.organization_id
    });

    res.json({
      success: true,
      message: 'User successfully removed from organization. User has been removed from all projects, teams, tasks, and related data.'
    });

  } catch (error) {
    console.error('Kick user error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Change member role (owners only)
const changeMemberRole = async (req, res) => {
  try {
    const { userId, role } = req.body;
    const changerId = req.user.user_id;

    if (!userId || !role) {
      return res.status(400).json({
        success: false,
        message: 'User ID and role are required'
      });
    }

    if (!['owner', 'manager', 'employee'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role. Must be owner, manager, or employee'
      });
    }

    // Get the user whose role is being changed
    const userToChange = await User.findById(userId);
    if (!userToChange) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Get the changer's user info
    const changer = await User.findById(changerId);
    if (!changer) {
      return res.status(404).json({
        success: false,
        message: 'Changer not found'
      });
    }

    // Find the organization where both users are members
    const changerMembership = changer.organizations.find(org => 
      userToChange.organizations.some(userOrg => 
        userOrg.organization_id.toString() === org.organization_id.toString()
      )
    );

    if (!changerMembership) {
      return res.status(404).json({
        success: false,
        message: 'No shared organization found'
      });
    }

    // Check if changer has permission (owner only)
    if (changerMembership.role !== 'owner') {
      return res.status(403).json({
        success: false,
        message: 'Only organization owners can change member roles'
      });
    }

    // Get the user's membership in the organization
    const userMembership = userToChange.organizations.find(org => 
      org.organization_id.toString() === changerMembership.organization_id.toString()
    );

    if (!userMembership) {
      return res.status(404).json({
        success: false,
        message: 'User is not a member of this organization'
      });
    }

    // Don't allow changing owner role through this endpoint
    if (userMembership.role === 'owner') {
      return res.status(403).json({
        success: false,
        message: 'Cannot change the organization owner\'s role'
      });
    }

    // Don't allow promoting to owner through this endpoint (owner transfer should be separate)
    if (role === 'owner') {
      return res.status(403).json({
        success: false,
        message: 'Cannot promote to owner through this endpoint'
      });
    }

    const oldRole = userMembership.role;

    // Update the role
    await userToChange.updateOrganizationRole(
      changerMembership.organization_id,
      role,
      userMembership.is_team_manager || false
    );

    res.json({
      success: true,
      message: `User role changed from ${oldRole} to ${role}`,
      data: {
        userId: userToChange._id,
        oldRole,
        newRole: role
      }
    });

  } catch (error) {
    console.error('Change member role error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Update organization settings (owners only)
const updateOrganization = async (req, res) => {
  try {
    const { active_organization_id, user_id, type, organizations } = req.user;
    const { name, description, industry, size, task_types } = req.body;

    // Check if user is owner of the organization
    const userOrg = organizations.find(org => org.organization_id.toString() === active_organization_id.toString());
    if (!userOrg || userOrg.role !== 'owner') {
      return res.status(403).json({
        success: false,
        message: 'Only organization owners can update organization settings'
      });
    }

    // Find the organization
    const organization = await Organization.findById(active_organization_id);
    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found'
      });
    }

    // Update organization fields
    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (industry !== undefined) updateData.industry = industry;
    if (size !== undefined) updateData.size = size;
    if (task_types !== undefined) updateData.task_types = task_types;

    // Update the organization
    const updatedOrganization = await Organization.findByIdAndUpdate(
      active_organization_id,
      updateData,
      { new: true, runValidators: true }
    );

    // Activity logging removed as requested

    res.json({
      success: true,
      message: 'Organization updated successfully',
      data: { organization: updatedOrganization }
    });

  } catch (error) {
    console.error('Update organization error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating organization',
      error: error.message
    });
  }
};

// Get organization members
const getOrganizationMembers = async (req, res) => {
  try {
    const { organizationId } = req.params;
    const { user_id } = req.user;

    // Find the organization
    const organization = await Organization.findById(organizationId);
    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found'
      });
    }

    // Check if user is a member of the organization
    const User = require('../models/User');
    const user = await User.findById(user_id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const userMembership = user.organizations.find(org => 
      org.organization_id.toString() === organizationId
    );
    
    if (!userMembership) {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this organization'
      });
    }

    // Get all members of the organization
    const members = await User.find({
      'organizations.organization_id': organizationId
    }).select('first_name last_name email position department organizations avatar_url');

    // Format the response
    const formattedMembers = members.map(member => {
      const membership = member.organizations.find(org => 
        org.organization_id.toString() === organizationId
      );
      return {
        _id: member._id,
        first_name: member.first_name,
        last_name: member.last_name,
        email: member.email,
        position: member.position,
        department: member.department,
        avatar_url: member.avatar_url,
        role: membership ? membership.role : 'member'
      };
    });

    res.json({
      success: true,
      data: {
        members: formattedMembers
      }
    });

  } catch (error) {
    console.error('Get organization members error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching organization members',
      error: error.message
    });
  }
};

// Leave organization
const leaveOrganization = async (req, res) => {
  try {
    const { organizationId } = req.params;
    const userId = req.user.user_id;

    // Get the user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check if user is a member of the organization
    const userMembership = user.organizations.find(org => 
      org.organization_id.toString() === organizationId
    );
    
    if (!userMembership) {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this organization'
      });
    }

    // Check if user is the organization owner
    if (userMembership.role === 'owner') {
      return res.status(403).json({
        success: false,
        message: 'Organization owners cannot leave the organization. Please transfer ownership first or contact support.'
      });
    }

    // Get organization info for logging
    const organization = await Organization.findById(organizationId);
    const organizationName = organization ? organization.name : 'Unknown Organization';

    // Get all teams in this organization for cleanup
    const Team = require('../models/Team');
    const teams = await Team.find({ organization_id: organizationId });
    
    // Handle team cleanup
    for (const team of teams) {
      const wasTeamLead = team.team_lead_id && team.team_lead_id.toString() === userId;
      
      // Remove user from team
      await team.removeMember(userId);
      
      // If the leaving user was team lead, reassign or delete team
      if (wasTeamLead) {
        if (team.members.length > 0) {
          // Reassign team lead to the first remaining member
          const newTeamLead = team.members[0];
          await team.setTeamLead(newTeamLead.user_id);
          
          // Notify the new team lead
          await notificationUtils.createNotificationIfEnabled({
            user_id: newTeamLead.user_id,
            type: 'role_changed',
            title: 'Promoted to Team Lead',
            message: `You have been automatically promoted to team lead for: ${team.name} (previous team lead left the organization)`,
            related_entity: { type: 'organization', id: organizationId },
            metadata: {
              team_id: team._id,
              team_name: team.name,
              organization_id: organizationId,
              old_role: 'member',
              new_role: 'team_lead',
              reason: 'previous_team_lead_left'
            }
          });
          
          // Log the team lead change
          const ActivityLog = require('../models/ActivityLog');
          await ActivityLog.logActivity({
            organization_id: organizationId,
            user_id: userId,
            action: 'role_changed',
            entity_type: 'team',
            entity_id: team._id,
            entity_name: team.name,
            metadata: { 
              previous_lead: userId, 
              new_lead: newTeamLead.user_id,
              reason: 'Previous team lead left organization'
            }
          });
        } else {
          // No members left, delete the team
          team.is_active = false;
          await team.save();
          
          // Log team deletion
          const ActivityLog = require('../models/ActivityLog');
          await ActivityLog.logActivity({
            organization_id: organizationId,
            user_id: userId,
            action: 'deleted',
            entity_type: 'team',
            entity_id: team._id,
            entity_name: team.name,
            metadata: { reason: 'No members remaining after user left organization' }
          });
        }
      }
    }

    // Get all projects in this organization
    const Project = require('../models/Project');
    const projects = await Project.find({ organization_id: organizationId });
    
    // Get all project IDs for task cleanup
    const projectIds = projects.map(p => p._id);
    
    // Remove user from all projects in this organization
    await Project.updateMany(
      { organization_id: organizationId },
      { $pull: { assignees: userId } }
    );

    // Remove user from all tasks in this organization
    const Task = require('../models/Task');
    
    // Unassign user from all tasks where they are assigned
    await Task.updateMany(
      { 
        project_id: { $in: projectIds },
        assigned_to: userId 
      },
      { $unset: { assigned_to: 1 } }
    );

    // Remove user from task watchers/observers if that field exists
    await Task.updateMany(
      { 
        project_id: { $in: projectIds },
        watchers: userId 
      },
      { $pull: { watchers: userId } }
    );

    // Remove user from task comments if they exist
    await Task.updateMany(
      { 
        project_id: { $in: projectIds },
        'comments.user_id': userId 
      },
      { $pull: { comments: { user_id: userId } } }
    );

    // Remove user from any notifications related to this organization
    const Notification = require('../models/Notification');
    await Notification.deleteMany({
      user_id: userId,
      organization_id: organizationId
    });

    // Remove user from any activity logs related to this organization
    const ActivityLog = require('../models/ActivityLog');
    await ActivityLog.deleteMany({
      user_id: userId,
      organization_id: organizationId
    });

    // Remove user from the organization
    await user.removeFromOrganization(organizationId);

    // Log the user leaving
    await ActivityLog.logActivity({
      organization_id: organizationId,
      user_id: userId,
      action: 'member_removed',
      entity_type: 'organization',
      entity_id: organizationId,
      entity_name: organizationName,
      metadata: { reason: 'User voluntarily left organization' }
    });

    res.json({
      success: true,
      message: 'Successfully left the organization. You have been removed from all teams, projects, tasks, and related data.'
    });

  } catch (error) {
    console.error('Leave organization error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Get current organization (user's active organization)
const getCurrentOrganization = async (req, res) => {
  try {
    const { active_organization_id } = req.user;

    if (!active_organization_id) {
      return res.status(404).json({
        success: false,
        message: 'No active organization found'
      });
    }

    const organization = await Organization.findById(active_organization_id)
      .populate('created_by', 'first_name last_name email');

    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found'
      });
    }

    res.json({
      success: true,
      data: {
        organization: {
          _id: organization._id,
          name: organization.name,
          description: organization.description,
          industry: organization.industry,
          size: organization.size,
          website: organization.website,
          address: organization.address,
          approved: organization.approved,
          task_types: organization.task_types || [],
          integrations: organization.integrations || {},
          avatar_url: organization.avatar_url,
          created_by: organization.created_by,
          createdAt: organization.createdAt,
          updatedAt: organization.updatedAt
        }
      }
    });

  } catch (error) {
    console.error('Get current organization error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Block organization (set approved to false)
const blockOrganization = async (req, res) => {
  try {
    const { orgId } = req.params;
    
    const organization = await Organization.findById(orgId);
    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found'
      });
    }

    organization.approved = false;
    await organization.save();

    res.json({
      success: true,
      message: 'Organization blocked successfully'
    });
  } catch (error) {
    console.error('Error blocking organization:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Delete organization with cascade deletion
const deleteOrganization = async (req, res) => {
  try {
    const { orgId } = req.params;
    
    const organization = await Organization.findById(orgId);
    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found'
      });
    }

    // Delete all tasks associated with this organization
    await Task.deleteMany({ organization_id: orgId });
    
    // Delete all projects associated with this organization
    await Project.deleteMany({ organization_id: orgId });
    
    // Remove organization from all users' organizations array
    await User.updateMany(
      { 'organizations.organization_id': orgId },
      { $pull: { organizations: { organization_id: orgId } } }
    );
    
    // Delete all notifications related to this organization
    await Notification.deleteMany({ organization_id: orgId });
    
    // Delete all activity logs related to this organization
    await ActivityLog.deleteMany({ organization_id: orgId });
    
    // Finally, delete the organization itself
    await Organization.findByIdAndDelete(orgId);

    res.json({
      success: true,
      message: 'Organization and all associated data deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting organization:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

const uploadOrganizationAvatar = async (req, res) => {
  try {
    const { active_organization_id, user_id, type, organizations } = req.user;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file provided'
      });
    }

    // Check if user is owner of the organization
    const userOrg = organizations.find(org => org.organization_id.toString() === active_organization_id.toString());
    if (!userOrg || userOrg.role !== 'owner') {
      return res.status(403).json({
        success: false,
        message: 'Only organization owners can upload avatars'
      });
    }

    // Validate image
    const validation = supabaseService.validateImageFile(req.file);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.error
      });
    }

    if (!supabaseService.isConfigured) {
      return res.status(503).json({
        success: false,
        message: 'Image upload service is not configured'
      });
    }

    // Get current organization
    const organization = await Organization.findById(active_organization_id);
    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found'
      });
    }

    // Delete old avatar if exists
    if (organization.avatar_url) {
      try {
        await supabaseService.deleteImage(organization.avatar_url);
      } catch (error) {
        console.error('Error deleting old avatar:', error);
      }
    }

    // Upload new avatar
    const fileName = `org-avatar-${active_organization_id}-${req.file.originalname}`;
    const avatarUrl = await supabaseService.uploadImage(
      req.file.buffer,
      fileName,
      'organization-avatars',
      req.file.mimetype
    );

    // Update organization with new avatar URL
    organization.avatar_url = avatarUrl;
    await organization.save();

    res.json({
      success: true,
      message: 'Organization avatar uploaded successfully',
      data: { avatar_url: avatarUrl }
    });

  } catch (error) {
    console.error('Upload organization avatar error:', error);
    res.status(500).json({
      success: false,
      message: 'Error uploading organization avatar',
      error: error.message
    });
  }
};

module.exports = {
  createOrganization,
  getAllOrganizations,
  getApprovedOrganizations,
  approveOrganization,
  rejectOrganization,
  getAllOrganizationsAdmin,
  getPendingOrganizations,
  getOrganizationById,
  getUserOrganizations,
  kickUser,
  changeMemberRole,
  updateOrganization,
  getOrganizationMembers,
  leaveOrganization,
  getCurrentOrganization,
  blockOrganization,
  deleteOrganization,
  uploadOrganizationAvatar,
  upload // Export multer upload middleware
};
