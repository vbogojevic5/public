const mongoose = require('mongoose');
const Project = require('../models/Project');
const Task = require('../models/Task');
const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');
const User = require('../models/User');
const notificationUtils = require('../utils/notificationUtils');

// Get all projects for an organization
const getProjects = async (req, res) => {
  try {
    const { active_organization_id, organizations } = req.user;
    const { 
      page = 1, 
      limit = 10, 
      status, 
      search, 
      sortBy = 'created_at', 
      sortOrder = 'desc' 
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
    
    if (status) query.status = status;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const projects = await Project.find(query)
      .populate('created_by', 'first_name last_name username email avatar_url')
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    // Get dynamic assignees from tasks for each project
    const projectsWithAssignees = await Promise.all(projects.map(async (project) => {
      const projectObj = project.toObject();
      const tasks = await Task.find({ project_id: project._id }).select('assigned_to');
      const assigneeIds = new Set();
      tasks.forEach(task => {
        if (task.assigned_to && Array.isArray(task.assigned_to)) {
          task.assigned_to.forEach(userId => {
            if (userId) {
              assigneeIds.add(userId.toString());
            }
          });
        }
      });
      
      // Fetch unique assignees with avatar_url
      const assignees = assigneeIds.size > 0
        ? await User.find({ _id: { $in: Array.from(assigneeIds) } })
            .select('first_name last_name username email avatar_url')
        : [];
      
      projectObj.assignees = assignees;
      return projectObj;
    }));

    const total = await Project.countDocuments(query);

    res.json({
      success: true,
      data: {
        projects: projectsWithAssignees,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching projects',
      error: error.message
    });
  }
};

// Get single project
const getProject = async (req, res) => {
  try {
    const { id } = req.params;
    const { active_organization_id, user_id, type, organizations } = req.user;

    const project = await Project.findById(id)
      .populate('created_by', 'first_name last_name username email avatar_url');

    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    // Check access permissions
    if (!project.canUserAccess(user_id, type, organizations)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Get project tasks
    const tasks = await Task.find({ project_id: id })
      .populate('assigned_to', 'first_name last_name username email avatar_url')
      .populate('created_by', 'first_name last_name username email avatar_url')
      .sort({ position: 1, created_at: -1 });
    
    // Get dynamic assignees from tasks (only for users who actually have tasks)
    const assigneeIds = new Set();
    tasks.forEach(task => {
      if (task.assigned_to && Array.isArray(task.assigned_to)) {
        task.assigned_to.forEach(user => {
          if (user && user._id) {
            assigneeIds.add(user._id.toString());
          }
        });
      }
    });
    
    // Fetch unique assignees with avatar_url
    const assignees = assigneeIds.size > 0 
      ? await User.find({ _id: { $in: Array.from(assigneeIds) } })
          .select('first_name last_name username email avatar_url')
      : [];
    
    const projectObj = project.toObject();
    projectObj.assignees = assignees;

    res.json({
      success: true,
      data: {
        project: projectObj,
        tasks
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching project',
      error: error.message
    });
  }
};

// Create new project
const createProject = async (req, res) => {
  try {
    const { active_organization_id, user_id, type, organizations } = req.user;
    const {
      name,
      description,
      client,
      start_date,
      end_date,
      assignees = [] // Ignored - assignees now come from tasks
    } = req.body;

    // Check permissions (only owners and managers can create projects)
    if (!active_organization_id) {
      // If no active organization is set, try to set the first organization as active
      if (organizations && organizations.length > 0) {
        const firstOrg = organizations[0];
        const user = await User.findById(user_id);
        if (user) {
          try {
            await user.setActiveOrganization(firstOrg.organization_id);
            // Update the active_organization_id for this request
            req.user.active_organization_id = firstOrg.organization_id;
            active_organization_id = firstOrg.organization_id;
          } catch (error) {
            console.error('Error setting active organization:', error);
            return res.status(400).json({
              success: false,
              message: 'No active organization found. Please select an organization first.'
            });
          }
        } else {
          return res.status(400).json({
            success: false,
            message: 'No active organization found. Please select an organization first.'
          });
        }
      } else {
        return res.status(400).json({
          success: false,
          message: 'No active organization found. Please select an organization first.'
        });
      }
    }

    const userOrg = organizations.find(org => org.organization_id.toString() === active_organization_id.toString());
    if (!userOrg || (!['owner', 'manager'].includes(userOrg.role) && type !== 'system_admin')) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions to create projects'
      });
    }

    const project = new Project({
      name,
      description,
      client,
      organization_id: active_organization_id,
      created_by: user_id,
      start_date: start_date ? new Date(start_date) : undefined,
      end_date: end_date ? new Date(end_date) : undefined
    });

    try {
      await project.save();
    } catch (saveError) {
      console.error('Error saving project:', saveError);
      return res.status(400).json({
        success: false,
        message: 'Error saving project',
        error: saveError.message
      });
    }

    // Populate the project for response
    await project.populate([
      { path: 'created_by', select: 'first_name last_name username email avatar_url' }
    ]);
    
    // Add empty assignees array - will be populated from tasks by frontend on subsequent loads
    const projectObj = project.toObject();
    projectObj.assignees = [];

    // Log activity
    try {
      await ActivityLog.logActivity({
        organization_id: active_organization_id,
        user_id,
        action: 'project_created',
        entity_type: 'project',
        entity_id: project._id,
        entity_name: project.name
      });
    } catch (logError) {
      console.error('Error logging activity:', logError);
      // Continue without logging
    }

    // Skip notification creation for project creation - project creator doesn't need a notification for their own action

    res.status(201).json({
      success: true,
      message: 'Project created successfully',
      data: { project: projectObj }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating project',
      error: error.message
    });
  }
};

// Update project
const updateProject = async (req, res) => {
  try {
    const { id } = req.params;
    const { active_organization_id, user_id, type, organizations } = req.user;
    const updates = req.body;

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    // Check permissions
    const userOrg = organizations.find(org => org.organization_id.toString() === active_organization_id.toString());
    if (!project.canUserAccess(user_id, type, organizations) || (!['owner', 'manager'].includes(userOrg?.role) && type !== 'system_admin')) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions to update project'
      });
    }

    // Track changes for activity log
    const changes = {};
    const allowedUpdates = ['name', 'description', 'client', 'status', 'start_date', 'end_date'];
    
    allowedUpdates.forEach(field => {
      if (updates[field] !== undefined && updates[field] !== project[field]) {
        changes[field] = {
          from: project[field],
          to: updates[field]
        };
      }
    });

    // Update project
    Object.assign(project, updates);
    await project.save();

    // Populate for response
    await project.populate([
      { path: 'created_by', select: 'first_name last_name username email avatar_url' }
    ]);
    
    // Get dynamic assignees from tasks
    const tasks = await Task.find({ project_id: project._id }).select('assigned_to');
    const assigneeIds = new Set();
    tasks.forEach(task => {
      if (task.assigned_to && Array.isArray(task.assigned_to)) {
        task.assigned_to.forEach(userId => {
          if (userId) {
            assigneeIds.add(userId.toString());
          }
        });
      }
    });
    
    // Fetch unique assignees with avatar_url
    const assignees = assigneeIds.size > 0
      ? await User.find({ _id: { $in: Array.from(assigneeIds) } })
          .select('first_name last_name username email avatar_url')
      : [];
    
    project.assignees = assignees;

    // Log activity
    if (Object.keys(changes).length > 0) {
      await ActivityLog.logActivity({
        organization_id: active_organization_id,
        user_id,
        action: 'project_updated',
        entity_type: 'project',
        entity_id: project._id,
        entity_name: project.name,
        changes
      });
    }

    res.json({
      success: true,
      message: 'Project updated successfully',
      data: { project }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating project',
      error: error.message
    });
  }
};

// Delete project
const deleteProject = async (req, res) => {
  try {
    const { id } = req.params;
    const { active_organization_id, user_id, type, organizations } = req.user;

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    // Check permissions (only owners and managers can delete)
    const userOrg = organizations.find(org => org.organization_id.toString() === active_organization_id.toString());
    if (!project.canUserAccess(user_id, type, organizations) || (!['owner', 'manager'].includes(userOrg?.role) && type !== 'system_admin')) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions to delete project'
      });
    }

    const projectName = project.name;
    const projectId = project._id;

    // Delete all tasks associated with this project
    const deleteTasksResult = await Task.deleteMany({ project_id: projectId });
    console.log(`Deleted ${deleteTasksResult.deletedCount} tasks associated with project ${projectId}`);

    // Delete the project
    await Project.findByIdAndDelete(projectId);

    // Log activity
    await ActivityLog.logActivity({
      organization_id: active_organization_id,
      user_id,
      action: 'project_deleted',
      entity_type: 'project',
      entity_id: projectId,
      entity_name: projectName,
      metadata: { 
        deletedTasksCount: deleteTasksResult.deletedCount 
      }
    });

    res.json({
      success: true,
      message: 'Project and all associated tasks deleted successfully',
      data: {
        deletedTasksCount: deleteTasksResult.deletedCount
      }
    });
  } catch (error) {
    console.error('Error deleting project:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting project',
      error: error.message
    });
  }
};

// Add member to project
const addMember = async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id: memberId } = req.body;
    const { active_organization_id, user_id, type, organizations } = req.user;

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    // Check permissions
    const userOrg = organizations.find(org => org.organization_id.toString() === active_organization_id.toString());
    if (!['owner', 'manager'].includes(userOrg?.role) && type !== 'system_admin') {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions to add members'
      });
    }

    // Note: Assignees are now managed through task assignments, not directly on projects
    // This function is deprecated but kept for backward compatibility

    res.json({
      success: true,
      message: 'Assignees are now managed through task assignments, not directly on projects'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error adding member',
      error: error.message
    });
  }
};

// Remove member from project
const removeMember = async (req, res) => {
  try {
    const { id, memberId } = req.params;
    const { active_organization_id, user_id, type, organizations } = req.user;

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    // Check permissions
    const userOrg = organizations.find(org => org.organization_id.toString() === active_organization_id.toString());
    if (!['owner', 'manager'].includes(userOrg?.role) && type !== 'system_admin') {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions to remove members'
      });
    }

    // Note: Assignees are now managed through task assignments
    // This function is deprecated

    // Log activity
    await ActivityLog.logActivity({
      organization_id: active_organization_id,
      user_id,
      action: 'project_member_removed',
      entity_type: 'project',
      entity_id: project._id,
      entity_name: project.name,
      metadata: { memberId }
    });

    // Create notification for removed member
    await notificationUtils.createNotificationIfEnabled({
      user_id: memberId,
      type: 'member_removed',
      title: 'Removed from Project',
      message: `You have been removed from project: ${project.name}`,
      related_entity: { type: 'project', id: project._id },
      metadata: {
        project_id: project._id,
        project_name: project.name,
        organization_id: project.organization_id,
        removed_by: user_id
      }
    });

    res.json({
      success: true,
      message: 'Assignees are now managed through task assignments'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error removing member',
      error: error.message
    });
  }
};

module.exports = {
  getProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
  addMember,
  removeMember
};
