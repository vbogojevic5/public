const Task = require('../models/Task');
const Project = require('../models/Project');
const Organization = require('../models/Organization');
const ActivityLog = require('../models/ActivityLog');
const Notification = require('../models/Notification');
const User = require('../models/User');
const SlackNotificationService = require('../services/slackNotificationService');
const notificationUtils = require('../utils/notificationUtils');

// Get all tasks for an organization or project
const getTasks = async (req, res) => {
  try {
    const { active_organization_id } = req.user;
    const { 
      project_id,
      page = 1, 
      limit = 20, 
      status, 
      priority,
      assigned_to,
      search, 
      sortBy = 'created_at', 
      sortOrder = 'desc' 
    } = req.query;

    const query = { organization_id: active_organization_id };
    
    if (project_id) {
      query.project_id = project_id;
    } else if (project_id === 'null' || project_id === null) {
      // Handle general tasks (no project)
      query.project_id = { $exists: false };
    }
    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (assigned_to) query.assigned_to = assigned_to;
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { key: { $regex: search, $options: 'i' } }
      ];
    }

    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const tasks = await Task.find(query)
      .populate('assigned_to', 'first_name last_name username email avatar_url')
      .populate('created_by', 'first_name last_name username email avatar_url')
      .populate('project_id', 'name project_number')
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Task.countDocuments(query);

    res.json({
      success: true,
      data: {
        tasks,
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
      message: 'Error fetching tasks',
      error: error.message
    });
  }
};

// Get single task
const getTask = async (req, res) => {
  try {
    const { id } = req.params;
    const { active_organization_id, user_id, type, organizations } = req.user;

    const task = await Task.findById(id)
      .populate('assigned_to', 'first_name last_name username email avatar_url')
      .populate('created_by', 'first_name last_name username email avatar_url')
      .populate('project_id', 'name project_number')
      .populate('comments.user_id', 'first_name last_name username email avatar_url')
      .populate('time_entries.user_id', 'first_name last_name username email avatar_url');

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    // Check access permissions
    const canAccess = await task.canUserAccess(user_id, type, organizations);
    if (!canAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    res.json({
      success: true,
      data: { task }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching task',
      error: error.message
    });
  }
};

// Create new task
const createTask = async (req, res) => {
  try {
    const { active_organization_id, user_id } = req.user;
    const {
      title,
      description,
      project_id,
      assigned_to,
      priority = 'medium',
      type = 'task',
      start_date,
      due_date,
      estimated_hours,
      category
    } = req.body;

    // Get organization to validate task type
    const organization = await Organization.findById(active_organization_id);
    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found'
      });
    }

    // Validate task type against organization's allowed task types (case-insensitive)
    if (organization.task_types && organization.task_types.length > 0) {
      const normalizedType = type.toLowerCase();
      const normalizedTaskTypes = organization.task_types.map(taskType => taskType.toLowerCase());
      
      if (!normalizedTaskTypes.includes(normalizedType)) {
        return res.status(400).json({
          success: false,
          message: `Invalid task type. Allowed types: ${organization.task_types.join(', ')}`
        });
      }
    }

    // Verify project exists and user has access (if project_id is provided)
    let project = null;
    if (project_id) {
      project = await Project.findById(project_id);
      if (!project) {
        return res.status(404).json({
          success: false,
          message: 'Project not found'
        });
      }

      if (!project.canUserAccess(user_id, req.user.type, req.user.organizations)) {
        return res.status(403).json({
          success: false,
          message: 'Access denied to project'
        });
      }
    }

    const taskData = {
      title,
      description,
      organization_id: active_organization_id,
      created_by: user_id,
      assigned_to: assigned_to || [],
      priority,
      type,
      start_date: start_date ? new Date(start_date) : undefined,
      due_date: due_date ? new Date(due_date) : undefined,
      estimated_hours,
      remaining_hours: estimated_hours,
      category
    };

    // Only add project_id if it exists
    if (project_id) {
      taskData.project_id = project_id;
    }

    const task = new Task(taskData);

    await task.save();

    // Populate for response
    const populateOptions = [
      { path: 'assigned_to', select: 'first_name last_name username email' },
      { path: 'created_by', select: 'first_name last_name username email' }
    ];
    
    if (task.project_id) {
      populateOptions.push({ path: 'project_id', select: 'name project_number' });
    }
    
    await task.populate(populateOptions);

    // Log activity
    await ActivityLog.logActivity({
      organization_id: active_organization_id,
      user_id,
      action: 'task_created',
      entity_type: 'task',
      entity_id: task._id,
      entity_name: task.title,
      metadata: { project_id, assigned_to }
    });

    // Create notification for assignees
    if (assigned_to && assigned_to.length > 0) {
      const notifications = assigned_to.map(assigneeId => ({
        user_id: assigneeId,
        type: 'task_assigned',
        title: 'Task Assigned',
        message: `You have been assigned to task: ${task.title}`,
        related_entity: { type: 'task', id: task._id }
      }));
      await notificationUtils.createBulkNotificationsIfEnabled(notifications);
    }

    // Send Slack notification
    try {
      await SlackNotificationService.sendTaskNotification(
        active_organization_id,
        task._id,
        'task_created'
      );
    } catch (slackError) {
      console.error('Slack notification error:', slackError);
      // Don't fail the request if Slack notification fails
    }

    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      data: { task }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating task',
      error: error.message
    });
  }
};

// Update task
const updateTask = async (req, res) => {
  try {
    const { id } = req.params;
    const { active_organization_id, user_id, type, organizations } = req.user;
    const updates = req.body;

    const task = await Task.findById(id);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    // Check access permissions
    const canAccess = await task.canUserAccess(user_id, type, organizations);
    if (!canAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Track changes for activity log
    const changes = {};
    const allowedUpdates = ['title', 'description', 'status', 'priority', 'start_date', 'due_date', 'estimated_hours', 'remaining_hours', 'category'];
    
    allowedUpdates.forEach(field => {
      if (updates[field] !== undefined && updates[field] !== task[field]) {
        changes[field] = {
          from: task[field],
          to: updates[field]
        };
      }
    });

    // Special handling for assignment changes
    if (updates.assigned_to !== undefined && JSON.stringify(updates.assigned_to) !== JSON.stringify(task.assigned_to)) {
      changes.assigned_to = {
        from: task.assigned_to,
        to: updates.assigned_to
      };
    }

    const oldStatus = task.status;
    const oldAssignedTo = task.assigned_to;

    // Update task
    Object.assign(task, updates);
    await task.save();

    // Populate for response
    await task.populate([
      { path: 'assigned_to', select: 'first_name last_name username email' },
      { path: 'created_by', select: 'first_name last_name username email' },
      { path: 'project_id', select: 'name key' }
    ]);

    // Log activity
    if (Object.keys(changes).length > 0) {
      await ActivityLog.logActivity({
        organization_id: active_organization_id,
        user_id,
        action: 'task_updated',
        entity_type: 'task',
        entity_id: task._id,
        entity_name: task.title,
        changes
      });
    }

    // Create notifications for status changes
    if (oldStatus !== task.status) {
      if (task.status === 'completed') {
        await notificationUtils.createNotificationIfEnabled({
          user_id: task.created_by,
          type: 'task_completed',
          title: 'Task Completed',
          message: `Task "${task.title}" has been completed`,
          related_entity: { type: 'task', id: task._id },
          metadata: {
            task_id: task._id,
            project_id: task.project_id,
            completed_by: user_id
          }
        });
      }
    }

    // Create notification for new assignees
    if (task.assigned_to && task.assigned_to.length > 0) {
      const newAssignees = task.assigned_to.filter(assigneeId => 
        !oldAssignedTo.some(oldId => oldId.toString() === assigneeId.toString())
      );
      
      if (newAssignees.length > 0) {
        const notifications = newAssignees.map(assigneeId => ({
          user_id: assigneeId,
          type: 'task_assigned',
          title: 'Task Assigned',
          message: `You have been assigned to task: ${task.title}`,
          related_entity: { type: 'task', id: task._id }
        }));
        await notificationUtils.createBulkNotificationsIfEnabled(notifications);
      }
    }

    // Create notifications for priority changes
    if (changes.priority && task.assigned_to && task.assigned_to.length > 0) {
      const priorityNotifications = task.assigned_to.map(assigneeId => ({
        user_id: assigneeId,
        type: 'priority_change',
        title: 'Priority Changed',
        message: `Task "${task.title}" priority changed from ${changes.priority.from} to ${changes.priority.to}`,
        related_entity: { type: 'task', id: task._id },
        metadata: {
          task_id: task._id,
          project_id: task.project_id,
          old_priority: changes.priority.from,
          new_priority: changes.priority.to,
          changed_by: user_id
        }
      }));
      await notificationUtils.createBulkNotificationsIfEnabled(priorityNotifications);
    }

    // Create notifications for due date changes
    if (changes.due_date && task.assigned_to && task.assigned_to.length > 0) {
      const dueDateNotifications = task.assigned_to.map(assigneeId => ({
        user_id: assigneeId,
        type: 'due_date_change',
        title: 'Due Date Changed',
        message: `Task "${task.title}" due date changed from ${changes.due_date.from ? changes.due_date.from.toLocaleDateString() : 'No date'} to ${changes.due_date.to ? changes.due_date.to.toLocaleDateString() : 'No date'}`,
        related_entity: { type: 'task', id: task._id },
        metadata: {
          task_id: task._id,
          project_id: task.project_id,
          old_due_date: changes.due_date.from,
          new_due_date: changes.due_date.to,
          changed_by: user_id
        }
      }));
      await notificationUtils.createBulkNotificationsIfEnabled(dueDateNotifications);
    }

    // Send Slack notification
    try {
      await SlackNotificationService.sendTaskNotification(
        active_organization_id,
        task._id,
        'task_updated'
      );
    } catch (slackError) {
      console.error('Slack notification error:', slackError);
      // Don't fail the request if Slack notification fails
    }

    res.json({
      success: true,
      message: 'Task updated successfully',
      data: { task }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating task',
      error: error.message
    });
  }
};

// Delete task
const deleteTask = async (req, res) => {
  try {
    const { id } = req.params;
    const { active_organization_id, user_id, type, organizations } = req.user;

    const task = await Task.findById(id);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    // Check permissions (only creator, assignee, or managers can delete)
    const canAccess = await task.canUserAccess(user_id, type, organizations);
    if (!canAccess && task.created_by.toString() !== user_id) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions to delete task'
      });
    }

    // Archive instead of hard delete
    task.archived = true;
    task.archived_at = new Date();
    await task.save();

    // Log activity
    await ActivityLog.logActivity({
      organization_id: active_organization_id,
      user_id,
      action: 'task_deleted',
      entity_type: 'task',
      entity_id: task._id,
      entity_name: task.title
    });

    res.json({
      success: true,
      message: 'Task archived successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting task',
      error: error.message
    });
  }
};

// Add comment to task
const addComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { text } = req.body;
    const { active_organization_id, user_id, type, organizations } = req.user;

    const task = await Task.findById(id);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    // Check access permissions
    const canAccess = await task.canUserAccess(user_id, type, organizations);
    if (!canAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    await task.addComment(user_id, text);

    // Get the newly added comment with populated user info
    await task.populate('comments.user_id', 'first_name last_name username email');
    const newComment = task.comments[task.comments.length - 1];

    // Log activity (comment is logged as comment_created separately, but we also log task interaction)
    await ActivityLog.logActivity({
      organization_id: active_organization_id,
      user_id,
      action: 'comment_created',
      entity_type: 'comment',
      entity_id: newComment._id,
      entity_name: task.title,
      metadata: { task_id: task._id, commentLength: text.length }
    });

    // Check for mentions and create notifications
    const mentionRegex = /@(\w+)/g;
    const mentions = text.match(mentionRegex);
    if (mentions) {
      // Get comment author's name for the notification message
      const commentAuthor = newComment.user_id;
      const authorName = commentAuthor 
        ? `${commentAuthor.first_name || ''} ${commentAuthor.last_name || ''}`.trim() || commentAuthor.username || 'Someone'
        : 'Someone';
      
      for (const mention of mentions) {
        const username = mention.substring(1); // Remove @ symbol
        try {
          const mentionedUser = await User.findOne({ username: username });
          if (mentionedUser && mentionedUser._id.toString() !== user_id) {
            await notificationUtils.createNotificationIfEnabled({
              user_id: mentionedUser._id,
              type: 'comment_mention',
              title: 'Mentioned in Comment',
              message: `${authorName} mentioned you in a comment on task "${task.title}"`,
              related_entity: { type: 'task', id: task._id },
              metadata: {
                task_id: task._id,
                project_id: task.project_id,
                comment_id: newComment._id,
                comment_author: user_id
              }
            });
          }
        } catch (error) {
          console.error('Error creating mention notification:', error);
        }
      }
    }

    // Create comment notifications for all task assignees (except the comment author)
    if (task.assigned_to && task.assigned_to.length > 0) {
      const assigneesToNotify = task.assigned_to.filter(assigneeId => 
        assigneeId.toString() !== user_id.toString()
      );
      
      if (assigneesToNotify.length > 0) {
        // Get comment author's name for the notification message
        const commentAuthor = newComment.user_id;
        const authorName = commentAuthor 
          ? `${commentAuthor.first_name || ''} ${commentAuthor.last_name || ''}`.trim() || commentAuthor.username || 'Someone'
          : 'Someone';
        
        const commentNotifications = assigneesToNotify.map(assigneeId => ({
          user_id: assigneeId,
          type: 'comment_added',
          title: 'New Comment Added',
          message: `${authorName} added a comment to task "${task.title}"`,
          related_entity: { type: 'task', id: task._id },
          metadata: {
            task_id: task._id,
            project_id: task.project_id,
            comment_id: newComment._id,
            comment_author: user_id
          }
        }));
        await notificationUtils.createBulkNotificationsIfEnabled(commentNotifications);
      }
    }

    res.json({
      success: true,
      message: 'Comment added successfully',
      data: {
        comment: newComment
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error adding comment',
      error: error.message
    });
  }
};

// Update comment
const updateComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const { text } = req.body;
    const { active_organization_id, user_id, type, organizations } = req.user;

    // Find task that contains this comment
    const task = await Task.findOne({ 'comments._id': commentId });
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found'
      });
    }

    // Check access permissions
    const canAccess = await task.canUserAccess(user_id, type, organizations);
    if (!canAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Check if user owns the comment
    const comment = task.comments.id(commentId);
    if (!comment || comment.user_id.toString() !== user_id) {
      return res.status(403).json({
        success: false,
        message: 'You can only edit your own comments'
      });
    }

    await task.updateComment(commentId, text);

    // Get the updated comment with populated user info
    await task.populate('comments.user_id', 'first_name last_name username email');
    const updatedComment = task.comments.id(commentId);

    res.json({
      success: true,
      message: 'Comment updated successfully',
      data: {
        comment: updatedComment
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating comment',
      error: error.message
    });
  }
};

// Delete comment
const deleteComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const { active_organization_id, user_id, type, organizations } = req.user;

    // Find task that contains this comment
    const task = await Task.findOne({ 'comments._id': commentId });
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found'
      });
    }

    // Check access permissions
    const canAccess = await task.canUserAccess(user_id, type, organizations);
    if (!canAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Check if user owns the comment
    const comment = task.comments.id(commentId);
    if (!comment || comment.user_id.toString() !== user_id) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete your own comments'
      });
    }

    await task.deleteComment(commentId);

    res.json({
      success: true,
      message: 'Comment deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting comment',
      error: error.message
    });
  }
};

// Add time entry to task
const addTimeEntry = async (req, res) => {
  try {
    const { id } = req.params;
    const { hours, description } = req.body;
    const { active_organization_id, user_id, type, organizations } = req.user;

    const task = await Task.findById(id);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    // Check access permissions
    const canAccess = await task.canUserAccess(user_id, type, organizations);
    if (!canAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    await task.addTimeEntry(user_id, hours, description);

    // Log activity
    await ActivityLog.logActivity({
      organization_id: active_organization_id,
      user_id,
      action: 'task_updated',
      entity_type: 'task',
      entity_id: task._id,
      entity_name: task.title,
      metadata: { hours, description, update_type: 'time_logged' }
    });

    res.json({
      success: true,
      message: 'Time entry added successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error adding time entry',
      error: error.message
    });
  }
};

// Update task status (for Kanban board)
const updateTaskStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, position } = req.body;
    const { active_organization_id, user_id, type, organizations } = req.user;

    const task = await Task.findById(id);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    // Check access permissions
    const canAccess = await task.canUserAccess(user_id, type, organizations);
    if (!canAccess) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const oldStatus = task.status;
    task.status = status;
    if (position !== undefined) task.position = position;
    
    await task.save();

    // Log activity
    await ActivityLog.logActivity({
      organization_id: active_organization_id,
      user_id,
      action: 'task_status_changed',
      entity_type: 'task',
      entity_id: task._id,
      entity_name: task.title,
      changes: { status: { from: oldStatus, to: status } }
    });

    // Create notification for status change
    if (status === 'completed' && oldStatus !== 'completed') {
      await notificationUtils.createNotificationIfEnabled({
        user_id: task.created_by,
        type: 'task_completed',
        title: 'Task Completed',
        message: `Task "${task.title}" has been completed`,
        related_entity: { type: 'task', id: task._id },
        metadata: {
          task_id: task._id,
          project_id: task.project_id,
          completed_by: user_id
        }
      });
    }

    // Send Slack notification
    try {
      const eventType = status === 'completed' ? 'task_completed' : 'task_updated';
      await SlackNotificationService.sendTaskNotification(
        active_organization_id,
        task._id,
        eventType
      );
    } catch (slackError) {
      console.error('Slack notification error:', slackError);
      // Don't fail the request if Slack notification fails
    }

    res.json({
      success: true,
      message: 'Task status updated successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating task status',
      error: error.message
    });
  }
};

// Claim task (for Slack interactions)
const claimTask = async (req, res) => {
  try {
    const { taskId, userId } = req.body;
    const { active_organization_id } = req.user;

    if (!taskId || !userId) {
      return res.status(400).json({
        success: false,
        message: 'Task ID and User ID are required'
      });
    }

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    // Check if task belongs to the user's organization
    if (task.organization_id.toString() !== active_organization_id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Check if user is already assigned
    if (task.assigned_to && task.assigned_to.includes(userId)) {
      return res.status(400).json({
        success: false,
        message: 'You are already assigned to this task'
      });
    }

    // Add user to assignees
    if (!task.assigned_to) {
      task.assigned_to = [];
    }
    task.assigned_to.push(userId);
    await task.save();

    // Populate assignee info for response
    await task.populate('assigned_to', 'first_name last_name username email avatar_url');

    // Activity logging removed for claim functionality

    // Send Slack notification about the claim
    try {
      await SlackNotificationService.sendTaskNotification(
        active_organization_id,
        task._id,
        'task_assigned',
        { claimedBy: userId }
      );
    } catch (slackError) {
      console.error('Slack notification error:', slackError);
      // Don't fail the request if Slack notification fails
    }

    res.json({
      success: true,
      message: 'Task claimed successfully',
      data: { task }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error claiming task',
      error: error.message
    });
  }
};

module.exports = {
  getTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
  addComment,
  updateComment,
  deleteComment,
  addTimeEntry,
  updateTaskStatus,
  claimTask
};
