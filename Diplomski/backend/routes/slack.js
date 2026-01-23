const express = require('express');
const axios = require('axios');
const querystring = require('querystring');
const {
  initiateSlackIntegration,
  handleSlackCallback,
  getSlackChannels,
  updateSlackChannels,
  sendSlackMessage,
  getSlackStatus,
  disconnectSlack,
  testSlackIntegration,
  debugOAuth,
  getUserSlackWorkspaces,
  testTaskNotification,
  setDefaultChannel,
  sendCustomSlackMessage,
  createSlackPoll,
  handleSlashCommand,
  handleInteractiveComponents,
  testSlashCommand
} = require('../controllers/slackController');
const { authenticateToken } = require('../middlewares/auth');
const { verifySlackRequest, handleSlackRequest } = require('../middlewares/slackVerification');

const router = express.Router();

const parseSlackBody = (req, res, next) => {
  if (req.body && Buffer.isBuffer(req.body)) {
    const bodyString = req.body.toString();
    req.rawBody = bodyString;
    
    const formData = querystring.parse(bodyString);
    
    if (formData.payload) {
      try {
        req.body = {
          ...formData,
          payload: JSON.parse(formData.payload)
        };
      } catch (error) {
        console.error('Error parsing payload JSON:', error);
        req.body = formData;
      }
    } else {
      req.body = formData;
    }
  }
  next();
};

/**
 * @swagger
 * /api/slack/integrate/{organizationId}:
 *   get:
 *     summary: Initiate Slack integration
 *     description: Start the Slack OAuth integration process for an organization
 *     tags: [Slack Integration]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: organizationId
 *         required: true
 *         schema:
 *           type: string
 *         description: Organization ID
 *     responses:
 *       200:
 *         description: Slack integration initiated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 authUrl:
 *                   type: string
 *                   description: Slack OAuth authorization URL
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/integrate/:organizationId', authenticateToken, initiateSlackIntegration);

/**
 * @swagger
 * /api/slack/callback:
 *   get:
 *     summary: Handle Slack OAuth callback
 *     description: Handle the OAuth callback from Slack after authorization
 *     tags: [Slack Integration]
 *     parameters:
 *       - in: query
 *         name: code
 *         required: true
 *         schema:
 *           type: string
 *         description: Authorization code from Slack
 *       - in: query
 *         name: state
 *         required: true
 *         schema:
 *           type: string
 *         description: State parameter for security
 *     responses:
 *       200:
 *         description: Slack integration completed successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Success'
 *       400:
 *         description: Bad request or invalid authorization code
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/callback', handleSlackCallback);

/**
 * @swagger
 * /api/slack/channels/{organizationId}:
 *   get:
 *     summary: Get Slack channels
 *     description: Get available Slack channels for an organization
 *     tags: [Slack Integration]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: organizationId
 *         required: true
 *         schema:
 *           type: string
 *         description: Organization ID
 *     responses:
 *       200:
 *         description: Slack channels retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 channels:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                         description: Channel ID
 *                       name:
 *                         type: string
 *                         description: Channel name
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/channels/:organizationId', authenticateToken, getSlackChannels);

/**
 * @swagger
 * /api/slack/channels/{organizationId}:
 *   put:
 *     summary: Update Slack channels
 *     description: Update the configured Slack channels for an organization
 *     tags: [Slack Integration]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: organizationId
 *         required: true
 *         schema:
 *           type: string
 *         description: Organization ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               channels:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     channel_id:
 *                       type: string
 *                       description: Channel ID
 *                     channel_name:
 *                       type: string
 *                       description: Channel name
 *                     is_default:
 *                       type: boolean
 *                       description: Whether this is the default channel
 *     responses:
 *       200:
 *         description: Slack channels updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     channels:
 *                       type: array
 *                       items:
 *                         type: object
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.put('/channels/:organizationId', authenticateToken, updateSlackChannels);

/**
 * @swagger
 * /api/slack/status/{organizationId}:
 *   get:
 *     summary: Get Slack integration status
 *     description: Get the Slack integration status for an organization
 *     tags: [Slack Integration]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: organizationId
 *         required: true
 *         schema:
 *           type: string
 *         description: Organization ID
 *     responses:
 *       200:
 *         description: Slack status retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 isConnected:
 *                   type: boolean
 *                   description: Whether Slack is connected
 *                 workspace:
 *                   type: string
 *                   description: Slack workspace name
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/status/:organizationId', authenticateToken, getSlackStatus);

/**
 * @swagger
 * /api/slack/disconnect/{organizationId}:
 *   delete:
 *     summary: Disconnect Slack integration
 *     description: Disconnect Slack integration for an organization
 *     tags: [Slack Integration]
 *     security:
 *       - bearerAuth: []
 *       - cookieAuth: []
 *     parameters:
 *       - in: path
 *         name: organizationId
 *         required: true
 *         schema:
 *           type: string
 *         description: Organization ID
 *     responses:
 *       200:
 *         description: Slack integration disconnected successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Success'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.delete('/disconnect/:organizationId', authenticateToken, disconnectSlack);

router.get('/test/:organizationId', authenticateToken, testSlackIntegration);
router.get('/debug', debugOAuth);

router.get('/workspaces', authenticateToken, getUserSlackWorkspaces);

router.post('/test-task-notification/:organizationId', authenticateToken, testTaskNotification);

router.put('/set-default-channel/:organizationId', authenticateToken, setDefaultChannel);

router.post('/send-message/:organizationId', authenticateToken, sendCustomSlackMessage);

router.post('/create-poll/:organizationId', authenticateToken, createSlackPoll);

router.post('/commands', verifySlackRequest, parseSlackBody, async (req, res) => {
  
const { command, text, trigger_id, user_id, team_id } = req.body;
  
  if (command !== '/task') {
    return res.status(200).json({
      response_type: 'ephemeral',
      text: 'Unknown command. Use /task to create a new task.'
    });
  }
  
  if (!trigger_id) {
    return res.status(200).json({
      response_type: 'ephemeral',
      text: 'Missing trigger_id. Please try again.'
    });
  }
  
  res.status(200).json({
    response_type: 'ephemeral',
    text: 'Opening task creation form...'
  });
  
  try {
    const Organization = require('../models/Organization');
    
    const organization = await Organization.findOne({ 
      'integrations.slack.team_id': team_id,
      'integrations.slack.is_active': true
    }).select('+integrations.slack.access_token');
    
    if (!organization) {
      if (req.body.response_url) {
        await axios.post(req.body.response_url, {
          response_type: 'ephemeral',
          text: 'Organization not found. Please ensure your organization has Slack integration enabled.'
        });
      }
      return;
    }
    
    const accessToken = organization.getSlackAccessToken();
    if (!accessToken) {
      if (req.body.response_url) {
        await axios.post(req.body.response_url, {
          response_type: 'ephemeral',
          text: 'Slack integration not properly configured. Please contact your administrator.'
        });
      }
      return;
    }
    
    const modalView = {
      type: 'modal',
      callback_id: 'task_creation_modal',
      title: {
        type: 'plain_text',
        text: 'Create New Task'
      },
      submit: {
        type: 'plain_text',
        text: 'Create Task'
      },
      close: {
        type: 'plain_text',
        text: 'Cancel'
      },
      blocks: [
        {
          type: 'input',
          block_id: 'title_input',
          element: {
            type: 'plain_text_input',
            action_id: 'title',
            placeholder: {
              type: 'plain_text',
              text: 'Enter task title'
            }
          },
          label: {
            type: 'plain_text',
            text: 'Task Title'
          }
        },
        {
          type: 'input',
          block_id: 'description_input',
          element: {
            type: 'plain_text_input',
            action_id: 'description',
            multiline: true,
            placeholder: {
              type: 'plain_text',
              text: 'Enter task description (optional)'
            }
          },
          label: {
            type: 'plain_text',
            text: 'Description'
          },
          optional: true
        },
        {
          type: 'input',
          block_id: 'priority_input',
          element: {
            type: 'static_select',
            action_id: 'priority',
            placeholder: {
              type: 'plain_text',
              text: 'Select priority'
            },
            options: [
              {
                text: {
                  type: 'plain_text',
                  text: 'Low'
                },
                value: 'low'
              },
              {
                text: {
                  type: 'plain_text',
                  text: 'Medium'
                },
                value: 'medium'
              },
              {
                text: {
                  type: 'plain_text',
                  text: 'High'
                },
                value: 'high'
              },
              {
                text: {
                  type: 'plain_text',
                  text: 'Urgent'
                },
                value: 'urgent'
              }
            ],
            initial_option: {
              text: {
                type: 'plain_text',
                text: 'Medium'
              },
              value: 'medium'
            }
          },
          label: {
            type: 'plain_text',
            text: 'Priority'
          }
        },
        {
          type: 'input',
          block_id: 'type_input',
          element: {
            type: 'static_select',
            action_id: 'type',
            placeholder: {
              type: 'plain_text',
              text: 'Select task type'
            },
            options: [
              {
                text: {
                  type: 'plain_text',
                  text: 'Task'
                },
                value: 'task'
              },
              {
                text: {
                  type: 'plain_text',
                  text: 'Bug'
                },
                value: 'bug'
              },
              {
                text: {
                  type: 'plain_text',
                  text: 'Feature'
                },
                value: 'feature'
              },
              {
                text: {
                  type: 'plain_text',
                  text: 'Improvement'
                },
                value: 'improvement'
              },
              {
                text: {
                  type: 'plain_text',
                  text: 'Epic'
                },
                value: 'epic'
              }
            ],
            initial_option: {
              text: {
                type: 'plain_text',
                text: 'Task'
              },
              value: 'task'
            }
          },
          label: {
            type: 'plain_text',
            text: 'Task Type'
          }
        },
        {
          type: 'input',
          block_id: 'start_date_input',
          element: {
            type: 'datepicker',
            action_id: 'start_date',
            placeholder: {
              type: 'plain_text',
              text: 'Select start date'
            }
          },
          label: {
            type: 'plain_text',
            text: 'Start Date'
          },
          optional: true
        },
        {
          type: 'input',
          block_id: 'due_date_input',
          element: {
            type: 'datepicker',
            action_id: 'due_date',
            placeholder: {
              type: 'plain_text',
              text: 'Select due date'
            }
          },
          label: {
            type: 'plain_text',
            text: 'Due Date'
          },
          optional: true
        }
      ]
    };

    const modalResponse = await axios.post('https://slack.com/api/views.open', {
      trigger_id: trigger_id,
      view: modalView
    }, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });

    if (!modalResponse.data.ok) {
      if (req.body.response_url) {
        await axios.post(req.body.response_url, {
          response_type: 'ephemeral',
          text: `Error opening task form: ${modalResponse.data.error}`
        });
      }
      return;
    }
    
  } catch (error) {
    if (req.body.response_url) {
      try {
        await axios.post(req.body.response_url, {
          response_type: 'ephemeral',
          text: `Error processing slash command: ${error.message}`
        });
      } catch (responseError) {
      }
    }
  }
});
router.post('/interactions', verifySlackRequest, parseSlackBody, handleInteractiveComponents);

router.post('/test-command', testSlashCommand);

router.post('/commands-minimal', (req, res) => {
  res.status(200).json({
    response_type: 'ephemeral',
    text: '✅ Bare minimal working!'
  });
});

module.exports = router;
