const mongoose = require('mongoose');
const User = require('../models/User');
const Organization = require('../models/Organization');
const Task = require('../models/Task');
const Project = require('../models/Project');

// API Health Check
const getApiHealth = async (req, res) => {
  try {
    res.json({
      success: true,
      data: {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        version: '1.0.0',
        uptime: process.uptime()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'API health check failed',
      error: error.message
    });
  }
};

// Database Health Check
const getDatabaseHealth = async (req, res) => {
  try {
    // Check database connection
    const dbState = mongoose.connection.readyState;
    const dbStates = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting'
    };

    if (dbState !== 1) {
      return res.status(503).json({
        success: false,
        data: {
          status: 'unhealthy',
          state: dbStates[dbState],
          timestamp: new Date().toISOString()
        }
      });
    }

    // Test database operations
    const userCount = await User.countDocuments();
    const orgCount = await Organization.countDocuments();
    const taskCount = await Task.countDocuments();
    const projectCount = await Project.countDocuments();

    res.json({
      success: true,
      data: {
        status: 'healthy',
        state: dbStates[dbState],
        timestamp: new Date().toISOString(),
        collections: {
          users: userCount,
          organizations: orgCount,
          tasks: taskCount,
          projects: projectCount
        }
      }
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      data: {
        status: 'unhealthy',
        error: error.message,
        timestamp: new Date().toISOString()
      }
    });
  }
};

// System Statistics
const getSystemStats = async (req, res) => {
  try {
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Get various statistics
    const [
      totalUsers,
      activeUsers,
      totalOrganizations,
      activeOrganizations,
      totalTasks,
      completedTasks,
      totalProjects,
      activeProjects,
      recentUsers,
      recentOrganizations,
      recentTasks
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ is_active: true }),
      Organization.countDocuments(),
      Organization.countDocuments({ approved: true }),
      Task.countDocuments(),
      Task.countDocuments({ status: 'done' }),
      Project.countDocuments(),
      Project.countDocuments({ status: { $in: ['active', 'in-progress'] } }),
      User.countDocuments({ created_at: { $gte: oneDayAgo } }),
      Organization.countDocuments({ created_at: { $gte: oneDayAgo } }),
      Task.countDocuments({ created_at: { $gte: oneDayAgo } })
    ]);

    // Calculate completion rate
    const taskCompletionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    res.json({
      success: true,
      data: {
        timestamp: new Date().toISOString(),
        overview: {
          totalUsers,
          activeUsers,
          totalOrganizations,
          activeOrganizations,
          totalTasks,
          completedTasks,
          totalProjects,
          activeProjects
        },
        metrics: {
          taskCompletionRate,
          activeUserRate: totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0,
          activeOrgRate: totalOrganizations > 0 ? Math.round((activeOrganizations / totalOrganizations) * 100) : 0
        },
        recentActivity: {
          newUsersToday: recentUsers,
          newOrganizationsToday: recentOrganizations,
          newTasksToday: recentTasks
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get system statistics',
      error: error.message
    });
  }
};

module.exports = {
  getApiHealth,
  getDatabaseHealth,
  getSystemStats
};
