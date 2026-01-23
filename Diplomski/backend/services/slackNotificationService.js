const axios = require('axios');
const Organization = require('../models/Organization');
const SlackMessage = require('../models/SlackMessage');
const Task = require('../models/Task');
const User = require('../models/User');

class SlackNotificationService {
  /**
   * Send task notification to Slack
   * @param {string} organizationId - Organization ID
   * @param {string} taskId - Task ID
   * @param {string} eventType - Type of event (created, updated, assigned, completed, etc.)
   * @param {Object} additionalData - Additional data for the notification
   */
  static async sendTaskNotification(organizationId, taskId, eventType, additionalData = {}) {
    try {
      // Only send notifications for specific events
      const allowedEvents = ['task_created', 'task_assigned', 'task_completed'];
      if (!allowedEvents.includes(eventType)) {
        return; // Skip notification for unwanted events
      }

      // Get organization and check Slack integration
      const organization = await Organization.findById(organizationId).select('+integrations.slack.access_token');
      if (!organization || !organization.isSlackActive()) {
        return;
      }

      // Get task details
      const task = await Task.findById(taskId).populate('assigned_to', 'first_name last_name username email');
      if (!task) {
        return;
      }

      // Get project details
      const Project = require('../models/Project');
      const project = await Project.findById(task.project_id);

      // Get default channel or first configured channel
      const slackChannels = organization.integrations?.slack?.channels || [];
      const defaultChannel = slackChannels.find(ch => ch.is_default) || slackChannels[0];
      
      if (!defaultChannel) {
        return;
      }

      const accessToken = organization.getSlackAccessToken();
      if (!accessToken) {
        return;
      }

      // Create notification message
      const message = this.createTaskNotificationMessage(task, project, eventType, additionalData);

      // Send message to Slack
      const slackResponse = await axios.post('https://slack.com/api/chat.postMessage', {
        channel: defaultChannel.channel_id,
        text: message.text,
        blocks: message.blocks
      }, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });

      if (!slackResponse.data.ok) {
        throw new Error(slackResponse.data.error);
      }

      // Save message reference
      await SlackMessage.createSlackMessage({
        organization_id: organizationId,
        task_id: taskId,
        channel: defaultChannel.channel_id,
        timestamp: slackResponse.data.ts,
        message_type: eventType,
        slack_team_id: organization.integrations.slack.team_id
      });

    } catch (error) {
      console.error('Error sending Slack notification:', error);
      
      // Record error in organization
      try {
        const organization = await Organization.findById(organizationId);
        if (organization) {
          await organization.recordSlackError(error);
        }
      } catch (recordError) {
        console.error('Error recording Slack error:', recordError);
      }
    }
  }

  /**
   * Create notification message for task events
   */
  static createTaskNotificationMessage(task, project, eventType, additionalData) {
    let assigneeName = 'Unassigned';
    
    if (task.assigned_to && task.assigned_to.length > 0) {
      // Handle array of assigned users
      const assigneeNames = task.assigned_to.map(user => {
        if (typeof user === 'object' && user.first_name !== undefined) {
          const username = user.username || '';
          // Show only @username if available, otherwise show name
          return username ? `@${username}` : `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Unknown User';
        }
        return 'Unknown User';
      });
      assigneeName = assigneeNames.join(', ');
    }

    const priorityEmoji = {
      'low': '🟢',
      'medium': '🟡',
      'high': '🟠',
      'urgent': '🔴'
    };

    const statusEmoji = {
      'todo': '📋',
      'in_progress': '🔄',
      'review': '👀',
      'completed': '✅',
      'cancelled': '❌'
    };

    const eventMessages = {
      'task_created': 'New task created🆕',
      'task_assigned': 'Task assigned',
      'task_completed': 'Task completed🎉'
    };

    const eventEmoji = {
      'task_created': '🆕',
      'task_assigned': '👤',
      'task_completed': '🎉'
    };

    const eventText = eventMessages[eventType] || 'Task event';
    const eventIcon = eventEmoji[eventType] || '📋';
    const priorityIcon = priorityEmoji[task.priority] || '🟡';
    const statusIcon = statusEmoji[task.status] || '📋';

    const text = `${eventIcon} ${eventText}: ${task.title}`;

    const blocks = [
      {
        type: 'header',
        text: {
          type: 'plain_text',
          text: `${eventIcon} ${eventText}`
        }
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*Task:* ${task.title}`
          },
          {
            type: 'mrkdwn',
            text: `*Project:* ${project ? project.name : 'Unknown Project'}`
          },
          {
            type: 'mrkdwn',
            text: `*Status:* ${statusIcon} ${task.status}`
          },
           {
             type: 'mrkdwn',
             text: `*Priority:* ${priorityIcon}`
           },
          {
            type: 'mrkdwn',
            text: `*Assignee:* ${assigneeName}`
          },
          {
            type: 'mrkdwn',
            text: `*Due Date:* ${task.due_date ? new Date(task.due_date).toLocaleDateString() : 'No due date'}`
          }
        ]
      }
    ];

    // Add description if available
    if (task.description) {
      blocks.push({
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Description:*\n${task.description}`
        }
      });
    }

    // Add additional context for specific events
    if (eventType === 'task_assigned' && additionalData.previousAssignee) {
      blocks.push({
        type: 'context',
        elements: [
          {
            type: 'mrkdwn',
            text: `Previously assigned to: ${additionalData.previousAssignee}`
          }
        ]
      });
    }

    // Add action buttons
    const actionButtons = [
      {
        type: 'button',
        text: {
          type: 'plain_text',
          text: 'View Task'
        },
        url: `${process.env.FRONTEND_URL}/task/${task._id}`,
        style: 'primary'
      }
    ];

    // Add "Claim Task" button for unassigned tasks
    if (assigneeName === 'Unassigned' && eventType === 'task_created') {
      actionButtons.push({
        type: 'button',
        text: {
          type: 'plain_text',
          text: 'Claim Task'
        },
        action_id: 'claim_task',
        value: JSON.stringify({
          taskId: task._id.toString(),
          organizationId: task.organization_id.toString()
        }),
        style: 'danger'
      });
    }

    blocks.push({
      type: 'actions',
      elements: actionButtons
    });

    return { text, blocks };
  }

  /**
   * Send notification for multiple events
   */
  static async sendBulkNotifications(organizationId, notifications) {
    const promises = notifications.map(notification => 
      this.sendTaskNotification(
        organizationId, 
        notification.taskId, 
        notification.eventType, 
        notification.additionalData
      )
    );

    await Promise.allSettled(promises);
  }

  /**
   * Test Slack integration
   */
  static async testSlackIntegration(organizationId) {
    try {
      const organization = await Organization.findById(organizationId);
      if (!organization || !organization.isSlackActive()) {
        return { success: false, message: 'Slack not integrated' };
      }

      const accessToken = organization.getSlackAccessToken();
      if (!accessToken) {
        return { success: false, message: 'No access token' };
      }

      // Test by getting team info
      const response = await axios.get('https://slack.com/api/team.info', {
        headers: { Authorization: `Bearer ${accessToken}` }
      });

      if (response.data.ok) {
        return { 
          success: true, 
          message: 'Slack integration is working',
          team: response.data.team
        };
      } else {
        return { success: false, message: response.data.error };
      }

    } catch (error) {
      return { success: false, message: error.message };
    }
  }
}

module.exports = SlackNotificationService;
