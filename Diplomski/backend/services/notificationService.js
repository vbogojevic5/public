const Task = require('../models/Task');
const Notification = require('../models/Notification');
const User = require('../models/User');
const notificationUtils = require('../utils/notificationUtils');

class NotificationService {
  /**
   * Check for overdue tasks and create notifications
   */
  static async checkOverdueTasks() {
    try {
      const now = new Date();
      const overdueTasks = await Task.find({
        status: { $nin: ['completed', 'cancelled'] },
        due_date: { $lt: now },
        assigned_to: { $exists: true, $ne: [] }
      }).populate('assigned_to', 'first_name last_name username email');

      for (const task of overdueTasks) {
        // Check if notification already exists for this task
        const existingNotification = await Notification.findOne({
          type: 'task_overdue',
          'metadata.task_id': task._id,
          created_at: { $gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) } // Within last 24 hours
        });

        if (!existingNotification && task.assigned_to.length > 0) {
          const notifications = task.assigned_to.map(assignee => ({
            user_id: assignee._id,
            type: 'task_overdue',
            title: 'Task Overdue',
            message: `Task "${task.title}" is overdue`,
            related_entity: { type: 'task', id: task._id },
            metadata: {
              task_id: task._id,
              project_id: task.project_id,
              due_date: task.due_date
            }
          }));
          await notificationUtils.createBulkNotificationsIfEnabled(notifications);
        }
      }

    } catch (error) {
      console.error('Error checking overdue tasks:', error);
    }
  }

  /**
   * Check for tasks due soon and create notifications
   */
  static async checkTasksDueSoon() {
    try {
      const now = new Date();
      const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      const dayAfterTomorrow = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);

      const tasksDueSoon = await Task.find({
        status: { $nin: ['completed', 'cancelled'] },
        due_date: { 
          $gte: tomorrow,
          $lt: dayAfterTomorrow
        },
        assigned_to: { $exists: true, $ne: [] }
      }).populate('assigned_to', 'first_name last_name username email');

      for (const task of tasksDueSoon) {
        // Check if notification already exists for this task
        const existingNotification = await Notification.findOne({
          type: 'task_due_soon',
          'metadata.task_id': task._id,
          created_at: { $gte: new Date(now.getTime() - 24 * 60 * 60 * 1000) } // Within last 24 hours
        });

        if (!existingNotification && task.assigned_to.length > 0) {
          const notifications = task.assigned_to.map(assignee => ({
            user_id: assignee._id,
            type: 'task_due_soon',
            title: 'Task Due Soon',
            message: `Task "${task.title}" is due soon`,
            related_entity: { type: 'task', id: task._id },
            metadata: {
              task_id: task._id,
              project_id: task.project_id,
              due_date: task.due_date
            }
          }));
          await notificationUtils.createBulkNotificationsIfEnabled(notifications);
        }
      }

    } catch (error) {
      console.error('Error checking tasks due soon:', error);
    }
  }

  /**
   * Run all notification checks
   */
  static async runNotificationChecks() {
    await this.checkOverdueTasks();
    await this.checkTasksDueSoon();
  }
}

module.exports = NotificationService;

