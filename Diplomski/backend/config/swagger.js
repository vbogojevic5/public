const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Team Management API',
      version: '1.0.0',
      description: 'API documentation for Team Management System',
      contact: {
        name: 'Team Management API Support',
        email: 'support@teammanagement.com'
      }
    },
    servers: [
      {
        url: process.env.BASE_URL || 'http://localhost:5000',
        description: 'Development server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        },
        cookieAuth: {
          type: 'apiKey',
          in: 'cookie',
          name: 'token'
        }
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'User ID'
            },
            email: {
              type: 'string',
              format: 'email',
              description: 'User email address'
            },
            firstName: {
              type: 'string',
              description: 'User first name'
            },
            lastName: {
              type: 'string',
              description: 'User last name'
            },
            role: {
              type: 'string',
              enum: ['user', 'admin'],
              description: 'User role'
            },
            isActive: {
              type: 'boolean',
              description: 'Whether user account is active'
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Account creation date'
            }
          }
        },
        Organization: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'Organization ID'
            },
            name: {
              type: 'string',
              description: 'Organization name'
            },
            description: {
              type: 'string',
              description: 'Organization description'
            },
            status: {
              type: 'string',
              enum: ['pending', 'approved', 'rejected'],
              description: 'Organization approval status'
            },
            memberCount: {
              type: 'number',
              description: 'Number of members in organization'
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Organization creation date'
            }
          }
        },
        Project: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'Project ID'
            },
            title: {
              type: 'string',
              description: 'Project title'
            },
            description: {
              type: 'string',
              description: 'Project description'
            },
            status: {
              type: 'string',
              enum: ['planning', 'active', 'completed', 'on-hold'],
              description: 'Project status'
            },
            priority: {
              type: 'string',
              enum: ['low', 'medium', 'high', 'urgent'],
              description: 'Project priority'
            },
            startDate: {
              type: 'string',
              format: 'date',
              description: 'Project start date'
            },
            endDate: {
              type: 'string',
              format: 'date',
              description: 'Project end date'
            },
            members: {
              type: 'array',
              items: {
                type: 'string'
              },
              description: 'Array of member user IDs'
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Project creation date'
            }
          }
        },
        Task: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'Task ID'
            },
            title: {
              type: 'string',
              description: 'Task title'
            },
            description: {
              type: 'string',
              description: 'Task description'
            },
            status: {
              type: 'string',
              enum: ['todo', 'in-progress', 'review', 'done'],
              description: 'Task status'
            },
            priority: {
              type: 'string',
              enum: ['low', 'medium', 'high', 'urgent'],
              description: 'Task priority'
            },
            type: {
              type: 'string',
              enum: ['task', 'bug', 'feature', 'improvement', 'epic'],
              description: 'Task type'
            },
            assignee: {
              type: 'string',
              description: 'Assigned user ID'
            },
            project: {
              type: 'string',
              description: 'Project ID'
            },
            team: {
              type: 'string',
              description: 'Team ID'
            },
            startDate: {
              type: 'string',
              format: 'date',
              description: 'Task start date'
            },
            dueDate: {
              type: 'string',
              format: 'date',
              description: 'Task due date'
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Task creation date'
            }
          }
        },
        Team: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'Team ID'
            },
            name: {
              type: 'string',
              description: 'Team name'
            },
            description: {
              type: 'string',
              description: 'Team description'
            },
            lead: {
              type: 'string',
              description: 'Team lead user ID'
            },
            members: {
              type: 'array',
              items: {
                type: 'string'
              },
              description: 'Array of member user IDs'
            },
            organization: {
              type: 'string',
              description: 'Organization ID'
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Team creation date'
            }
          }
        },
        Notification: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'Notification ID'
            },
            title: {
              type: 'string',
              description: 'Notification title'
            },
            message: {
              type: 'string',
              description: 'Notification message'
            },
            type: {
              type: 'string',
              enum: ['info', 'warning', 'error', 'success'],
              description: 'Notification type'
            },
            isRead: {
              type: 'boolean',
              description: 'Whether notification is read'
            },
            userId: {
              type: 'string',
              description: 'Target user ID'
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Notification creation date'
            }
          }
        },
        OrganizationInvitation: {
          type: 'object',
          properties: {
            _id: {
              type: 'string',
              description: 'Invitation ID'
            },
            email: {
              type: 'string',
              format: 'email',
              description: 'Invited user email'
            },
            organization: {
              type: 'string',
              description: 'Organization ID'
            },
            invitedBy: {
              type: 'string',
              description: 'User ID who sent invitation'
            },
            status: {
              type: 'string',
              enum: ['pending', 'accepted', 'declined', 'cancelled'],
              description: 'Invitation status'
            },
            createdAt: {
              type: 'string',
              format: 'date-time',
              description: 'Invitation creation date'
            }
          }
        },
        Error: {
          type: 'object',
          properties: {
            error: {
              type: 'string',
              description: 'Error message'
            },
            status: {
              type: 'number',
              description: 'HTTP status code'
            }
          }
        },
        Success: {
          type: 'object',
          properties: {
            message: {
              type: 'string',
              description: 'Success message'
            },
            data: {
              type: 'object',
              description: 'Response data'
            }
          }
        }
      }
    },
    security: [
      {
        bearerAuth: []
      },
      {
        cookieAuth: []
      }
    ]
  },
  apis: ['./routes/*.js', './controllers/*.js']
};

const specs = swaggerJsdoc(options);

module.exports = specs;
