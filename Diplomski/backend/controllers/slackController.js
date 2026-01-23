const axios = require('axios');
const Organization = require('../models/Organization');
const SlackMessage = require('../models/SlackMessage');
const Task = require('../models/Task');
const User = require('../models/User');

const SLACK_CLIENT_ID = process.env.SLACK_CLIENT_ID;
const SLACK_CLIENT_SECRET = process.env.SLACK_CLIENT_SECRET;
const SLACK_REDIRECT_URI = process.env.SLACK_REDIRECT_URI;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:4200';

const fetchPaginatedData = async (url, headers, params, key) => {
  const data = [];
  let cursor = null;
  
  while (true) {
    const requestParams = { ...params };
    if (cursor) {
      requestParams.cursor = cursor;
    }
    
    try {
      const response = await axios.get(url, { headers, params: requestParams });
      const responseData = response.data;
      
      if (!responseData.ok) {
        throw new Error(responseData.error || 'Slack API error');
      }
      
      data.push(...responseData[key]);
      
      // Check for pagination
      const nextCursor = responseData.response_metadata?.next_cursor;
      if (!nextCursor) {
        break;
      }
      cursor = nextCursor;
    } catch (error) {
      console.error('Error fetching paginated data:', error.message);
      throw error;
    }
  }
  
  return data;
};

const initiateSlackIntegration = async (req, res) => {
  try {
    const { organizationId } = req.params;
    const userId = req.user.user_id;

    const organization = await Organization.findById(organizationId).select('+integrations.slack.access_token');
    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found'
      });
    }

    const user = await require('../models/User').findById(userId);
    const userMembership = user.organizations.find(org => 
      org.organization_id.toString() === organizationId && org.role === 'owner'
    );

    if (!userMembership) {
      return res.status(403).json({
        success: false,
        message: 'Only organization owners can integrate Slack'
      });
    }

    const slackAuthUrl = `https://slack.com/oauth/v2/authorize?` +
      `client_id=${SLACK_CLIENT_ID}&` +
      `scope=canvases:write,channels:history,channels:join,channels:read,chat:write,groups:history,groups:read,im:write,reactions:write,reminders:write,users:read,users:read.email,team:read,incoming-webhook,chat:write.public&` +
      `redirect_uri=${SLACK_REDIRECT_URI}&` +
      `state=${organizationId}`;

    res.json({
      success: true,
      data: {
        auth_url: slackAuthUrl
      }
    });

  } catch (error) {
    console.error('Initiate Slack integration error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

const handleSlackCallback = async (req, res) => {
  try {
    const { code, state: organizationId } = req.query;

    if (!code || !organizationId) {
      return res.redirect(`${FRONTEND_URL}/organization-settings?error=authorization_failed`);
    }
    
    const tokenResponse = await axios.post('https://slack.com/api/oauth.v2.access', 
      new URLSearchParams({
        client_id: SLACK_CLIENT_ID,
        client_secret: SLACK_CLIENT_SECRET,
        code: code,
        redirect_uri: SLACK_REDIRECT_URI
      }), {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    );

    const tokenData = tokenResponse.data;

    if (!tokenData.ok) {
      console.error('Slack OAuth error:', tokenData.error);
      return res.redirect(`${FRONTEND_URL}/organization-settings?error=oauth_failed&details=${encodeURIComponent(tokenData.error)}`);
    }

    const teamResponse = await axios.get('https://slack.com/api/team.info', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` }
    });

    const teamData = teamResponse.data;

    // Save integration data to organization
    const organization = await Organization.findById(organizationId).select('+integrations.slack.access_token');
    if (!organization) {
      return res.redirect(`${FRONTEND_URL}/organization-settings?error=organization_not_found`);
    }

    const slackIntegrationData = {
      team_id: tokenData.team.id,
      access_token: tokenData.access_token,
      bot_user_id: tokenData.bot_user_id,
      team_name: teamData.team?.name || 'Unknown Team',
      scope: tokenData.scope,
      channels: [],
      is_active: true,
      last_sync_at: new Date()
    };

    await organization.setSlackIntegration(slackIntegrationData);

    res.redirect(`${FRONTEND_URL}/organization-settings?slack_integrated=true`);

  } catch (error) {
    console.error('Slack callback error:', error);
    console.error('Error details:', error.response?.data || error.message);
    res.redirect(`${FRONTEND_URL}/organization-settings?error=integration_failed&details=${encodeURIComponent(error.message)}`);
  }
};

const getSlackChannels = async (req, res) => {
  try {
    const { organizationId } = req.params;
    const userId = req.user.user_id;

    // Verify user has access to organization
    const user = await require('../models/User').findById(userId);
    const userMembership = user.organizations.find(org => 
      org.organization_id.toString() === organizationId
    );

    if (!userMembership) {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this organization'
      });
    }

    const organization = await Organization.findById(organizationId).select('+integrations.slack.access_token');
    
    if (!organization || !organization.isSlackActive()) {
      return res.status(400).json({
        success: false,
        message: 'Slack is not integrated with this organization'
      });
    }

    const accessToken = organization.getSlackAccessToken();
    if (!accessToken) {
      return res.status(400).json({
        success: false,
        message: 'Slack access token not available'
      });
    }

    const headers = { Authorization: `Bearer ${accessToken}` };
    const channelParams = { types: 'public_channel,private_channel', limit: 200 };
    const userParams = { limit: 200 };

    const [allChannels, allUsers] = await Promise.all([
      fetchPaginatedData('https://slack.com/api/conversations.list', headers, channelParams, 'channels'),
      fetchPaginatedData('https://slack.com/api/users.list', headers, userParams, 'members')
    ]);
  
    const validChannels = allChannels.filter(ch => !ch.is_archived);

    const validUsers = allUsers.filter(user => 
      !user.is_bot && 
      !user.deleted && 
      !user.is_restricted && 
      !user.is_ultra_restricted
    );

    res.json({
      success: true,
      data: {
        channels: validChannels,
        users: validUsers
      }
    });

  } catch (error) {
    console.error('Get Slack channels error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching Slack channels',
      error: error.message
    });
  }
};

const updateSlackChannels = async (req, res) => {
  try {
    const { organizationId } = req.params;
    const { channels } = req.body;
    const userId = req.user.user_id;

    const user = await require('../models/User').findById(userId);
    const userMembership = user.organizations.find(org => 
      org.organization_id.toString() === organizationId && org.role === 'owner'
    );

    if (!userMembership) {
      return res.status(403).json({
        success: false,
        message: 'Only organization owners can update Slack configuration'
      });
    }

    // Get organization and check Slack integration
    const organization = await Organization.findById(organizationId).select('+integrations.slack.access_token');
    if (!organization || !organization.isSlackActive()) {
      return res.status(400).json({
        success: false,
        message: 'Slack is not integrated with this organization'
      });
    }

    // Update channels configuration using updateOne to avoid validation issues
    await Organization.updateOne(
      { _id: organizationId },
      { 
        $set: { 
          'integrations.slack.channels': channels 
        } 
      }
    );

    res.json({
      success: true,
      message: 'Slack channels updated successfully',
      data: {
        channels: channels
      }
    });

  } catch (error) {
    console.error('Update Slack channels error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating Slack channels',
      error: error.message
    });
  }
};

const sendSlackMessage = async (req, res) => {
  try {
    const { organizationId, taskId } = req.params;
    const { message, channel } = req.body;
    const userId = req.user.user_id;

    const user = await require('../models/User').findById(userId);
    const userMembership = user.organizations.find(org => 
      org.organization_id.toString() === organizationId
    );

    if (!userMembership) {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this organization'
      });
    }

    const organization = await Organization.findById(organizationId).select('+integrations.slack.access_token');
    if (!organization || !organization.isSlackActive()) {
      return res.status(400).json({
        success: false,
        message: 'Slack is not integrated with this organization'
      });
    }

    const accessToken = organization.getSlackAccessToken();
    if (!accessToken) {
      return res.status(400).json({
        success: false,
        message: 'Slack access token not available'
      });
    }

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    const targetChannel = channel || organization.integrations.slack.channels?.find(ch => ch.is_default)?.channel_id;
    if (!targetChannel) {
      return res.status(400).json({
        success: false,
        message: 'No Slack channel configured for notifications'
      });
    }

    const slackResponse = await axios.post('https://slack.com/api/chat.postMessage', {
      channel: targetChannel,
      text: message || `Task Update: ${task.title}`,
      blocks: [
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `*${task.title}*\n${task.description || 'No description'}\n\n*Status:* ${task.status}\n*Priority:* ${task.priority}\n*Assignee:* ${task.assigned_to ? 'Assigned' : 'Unassigned'}`
          }
        }
      ]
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
      channel: targetChannel,
      timestamp: slackResponse.data.ts,
      message_type: 'task_updated',
      slack_team_id: organization.integrations.slack.team_id
    });

    res.json({
      success: true,
      message: 'Message sent to Slack successfully',
      data: {
        timestamp: slackResponse.data.ts,
        channel: targetChannel
      }
    });

  } catch (error) {
    console.error('Send Slack message error:', error);
    res.status(500).json({
      success: false,
      message: 'Error sending Slack message',
      error: error.message
    });
  }
};

const getSlackStatus = async (req, res) => {
  try {
    const { organizationId } = req.params;
    const userId = req.user.user_id;

    const user = await require('../models/User').findById(userId);
    const userMembership = user.organizations.find(org => 
      org.organization_id.toString() === organizationId
    );

    if (!userMembership) {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this organization'
      });
    }

    const organization = await Organization.findById(organizationId).select('+integrations.slack.access_token');
    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found'
      });
    }

    const isIntegrated = organization.isSlackActive();
    const slackData = organization.integrations?.slack ? {
      team_name: organization.integrations.slack.team_name,
      team_id: organization.integrations.slack.team_id,
      channels: organization.integrations.slack.channels || [],
      is_active: organization.integrations.slack.is_active,
      last_sync_at: organization.integrations.slack.last_sync_at
    } : null;

    res.json({
      success: true,
      data: {
        is_integrated: isIntegrated,
        slack: slackData
      }
    });

  } catch (error) {
    console.error('Get Slack status error:', error);
    res.status(500).json({
      success: false,
      message: 'Error getting Slack status',
      error: error.message
    });
  }
};

const disconnectSlack = async (req, res) => {
  try {
    const { organizationId } = req.params;
    const userId = req.user.user_id;

    const user = await require('../models/User').findById(userId);
    const userMembership = user.organizations.find(org => 
      org.organization_id.toString() === organizationId && org.role === 'owner'
    );

    if (!userMembership) {
      return res.status(403).json({
        success: false,
        message: 'Only organization owners can disconnect Slack'
      });
    }

    const organization = await Organization.findById(organizationId).select('+integrations.slack.access_token');
    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found'
      });
    }

    await organization.deactivateSlack();

    res.json({
      success: true,
      message: 'Slack integration disconnected successfully'
    });

  } catch (error) {
    console.error('Disconnect Slack error:', error);
    res.status(500).json({
      success: false,
      message: 'Error disconnecting Slack',
      error: error.message
    });
  }
};

const testSlackIntegration = async (req, res) => {
  try {
    const { organizationId } = req.params;
    
    const organization = await Organization.findById(organizationId).select('+integrations.slack.access_token');
    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found'
      });
    }

    if (!organization.isSlackActive()) {
      return res.status(400).json({
        success: false,
        message: 'Slack not integrated with this organization'
      });
    }

    const accessToken = organization.getSlackAccessToken();
    if (!accessToken) {
      return res.status(400).json({
        success: false,
        message: 'No Slack access token available'
      });
    }

    const response = await axios.get('https://slack.com/api/team.info', {
      headers: { Authorization: `Bearer ${accessToken}` }
    });

    if (response.data.ok) {
      res.json({
        success: true,
        message: 'Slack integration is working!',
        data: {
          team_name: response.data.team.name,
          team_id: response.data.team.id,
          domain: response.data.team.domain
        }
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Slack API error',
        error: response.data.error
      });
    }

  } catch (error) {
    console.error('Test Slack integration error:', error);
    res.status(500).json({
      success: false,
      message: 'Error testing Slack integration',
      error: error.message
    });
  }
};

const getUserSlackWorkspaces = async (req, res) => {
  try {
    const userId = req.user.user_id;
    
    res.json({
      success: true,
      message: 'To connect to a specific workspace, click "Connect to Slack" and select your desired workspace from the Slack authorization page.',
      data: {
        workspaces: [],
        note: 'Slack will show you all workspaces you have access to during the OAuth flow'
      }
    });

  } catch (error) {
    console.error('Get user Slack workspaces error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

const debugOAuth = async (req, res) => {
  try {
    const { code } = req.query;
    
    if (!code) {
      return res.json({
        success: false,
        message: 'No code provided'
      });
    }

    // Try OAuth v2 with form data
    try {
      const response = await axios.post('https://slack.com/api/oauth.v2.access', 
        new URLSearchParams({
          client_id: SLACK_CLIENT_ID,
          client_secret: SLACK_CLIENT_SECRET,
          code: code,
          redirect_uri: SLACK_REDIRECT_URI
        }), {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
          }
        }
      );
      
      res.json({
        success: true,
        message: 'OAuth v2 successful',
        data: response.data
      });
    } catch (error) {
      res.json({
        success: false,
        message: 'OAuth v2 failed',
        error: error.response?.data || error.message
      });
    }

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Debug error',
      error: error.message
    });
  }
};

const testTaskNotification = async (req, res) => {
  try {
    const { organizationId } = req.params;
    const { taskId } = req.body;
    
    if (!taskId) {
      return res.status(400).json({
        success: false,
        message: 'Task ID is required'
      });
    }

    const SlackNotificationService = require('../services/slackNotificationService');
    
    await SlackNotificationService.sendTaskNotification(
      organizationId,
      taskId,
      'task_created'
    );

    res.json({
      success: true,
      message: 'Task notification sent successfully'
    });

  } catch (error) {
    console.error('Test task notification error:', error);
    res.status(500).json({
      success: false,
      message: 'Error sending task notification',
      error: error.message
    });
  }
};

const setDefaultChannel = async (req, res) => {
  try {
    const { organizationId } = req.params;
    const { channelId } = req.body;

    if (!channelId) {
      return res.status(400).json({
        success: false,
        message: 'Channel ID is required'
      });
    }

    const organization = await Organization.findById(organizationId).select('+integrations.slack.access_token');
    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found'
      });
    }

    if (!organization.isSlackActive()) {
      return res.status(400).json({
        success: false,
        message: 'Slack is not integrated with this organization'
      });
    }

    const channels = organization.integrations.slack.channels || [];
    const channel = channels.find(ch => ch.channel_id === channelId);
    
    if (!channel) {
      return res.status(400).json({
        success: false,
        message: 'Channel not found in configured channels'
      });
    }

    channels.forEach(ch => ch.is_default = false);
    channel.is_default = true;

    await Organization.updateOne(
      { _id: organizationId },
      { $set: { 'integrations.slack.channels': channels } }
    );

    res.json({
      success: true,
      message: 'Default channel set successfully',
      data: {
        defaultChannel: channel
      }
    });

  } catch (error) {
    console.error('Set default channel error:', error);
    res.status(500).json({
      success: false,
      message: 'Error setting default channel',
      error: error.message
    });
  }
};

const sendCustomSlackMessage = async (req, res) => {
  try {
    const { organizationId } = req.params;
    const { channel_id, message } = req.body;

    if (!channel_id || !message) {
      return res.status(400).json({
        success: false,
        message: 'Channel ID and message are required'
      });
    }

    // Get organization with Slack integration
    const organization = await Organization.findById(organizationId).select('+integrations.slack.access_token');
    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found'
      });
    }

    if (!organization.isSlackActive()) {
      return res.status(400).json({
        success: false,
        message: 'Slack not integrated with this organization'
      });
    }

    const accessToken = organization.getSlackAccessToken();
    if (!accessToken) {
      return res.status(400).json({
        success: false,
        message: 'No Slack access token available'
      });
    }

    const slackResponse = await axios.post('https://slack.com/api/chat.postMessage', {
      channel: channel_id,
      text: message,
      link_names: true
    }, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      }
    });

    if (!slackResponse.data.ok) {
      return res.status(400).json({
        success: false,
        message: `Slack API error: ${slackResponse.data.error}`
      });
    }

    res.json({
      success: true,
      message: 'Custom message sent successfully',
      data: {
        channel_id: channel_id,
        timestamp: slackResponse.data.ts
      }
    });

  } catch (error) {
    console.error('Error sending custom Slack message:', error);
    res.status(500).json({
      success: false,
      message: 'Error sending custom message',
      error: error.message
    });
  }
};

const createSlackPoll = async (req, res) => {
  try {
    const { organizationId } = req.params;
    const { question, options, channel_id } = req.body;

    if (!question || !options || !Array.isArray(options) || options.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Question and at least 2 options are required'
      });
    }

    if (!channel_id) {
      return res.status(400).json({
        success: false,
        message: 'Channel ID is required'
      });
    }

    // Get organization with Slack integration
    const organization = await Organization.findById(organizationId).select('+integrations.slack.access_token');
    if (!organization) {
      return res.status(404).json({
        success: false,
        message: 'Organization not found'
      });
    }

    if (!organization.isSlackActive()) {
      return res.status(400).json({
        success: false,
        message: 'Slack not integrated with this organization'
      });
    }

    const accessToken = organization.getSlackAccessToken();
    if (!accessToken) {
      return res.status(400).json({
        success: false,
        message: 'No Slack access token available'
      });
    }

    // Create a simple poll message with emoji reactions
    const pollText = `@everyone 📊 *${question}*\n\n` + 
      options.map((option, index) => {
        const emoji = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'][index];
        return `${emoji} ${option.trim()}`;
      }).join('\n') + 
      '\n\n*React with emojis to vote! @everyone*';

    // Send poll message to Slack
    const slackResponse = await axios.post('https://slack.com/api/chat.postMessage', {
      channel: channel_id,
      text: pollText,
      link_names: true
    }, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      }
    });

    if (!slackResponse.data.ok) {
      return res.status(400).json({
        success: false,
        message: `Slack API error: ${slackResponse.data.error}`
      });
    }

    const messageTs = slackResponse.data.ts;
    const emojis = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'keycap_ten'];
    
    // First, try to join the channel if the bot is not a member
    try {
      await axios.post('https://slack.com/api/conversations.join', {
        channel: channel_id
      }, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });
    } catch (joinError) {
      // Bot might already be a member, continue
    }
    
    // Add reactions for each poll option
    for (let index = 0; index < options.length && index < emojis.length; index++) {
      try {
        await axios.post('https://slack.com/api/reactions.add', {
          channel: channel_id,
          timestamp: messageTs,
          name: emojis[index]
        }, {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        });
        
        // Add a small delay between reactions to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        console.error(`Could not add reaction ${emojis[index]}:`, error.response?.data || error.message);
      }
    }

    res.json({
      success: true,
      message: 'Poll created successfully with emoji reactions',
      data: {
        channel_id: channel_id,
        timestamp: slackResponse.data.ts,
        poll_question: question,
        poll_options: options
      }
    });

  } catch (error) {
    console.error('Error creating Slack poll:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating poll',
      error: error.message
    });
  }
};

const handleSlashCommand = async (req, res) => {
  try {
    
    const { command, text, trigger_id, user_id, team_id, channel_id, response_url } = req.body;

    if (command !== '/task') {
      return res.status(200).json({
        response_type: 'ephemeral',
        text: 'Unknown command. Use /task to create a new task.'
      });
    }

    res.status(200).json({
      response_type: 'ephemeral',
      text: '🔄 Opening task creation form...'
    });

    processSlashCommandAsync(req.body);

  } catch (error) {
    console.error('Slash command error:', error);
    res.status(200).json({
      response_type: 'ephemeral',
      text: '❌ Error processing slash command. Please try again or contact support.'
    });
  }
};

const processSlashCommandAsync = async (commandData) => {
  try {
    const { trigger_id, user_id, team_id, response_url } = commandData;

    const organization = await Organization.findOne({ 
      'integrations.slack.team_id': team_id,
      'integrations.slack.is_active': true
    }).select('+integrations.slack.access_token');

    if (!organization) {
      await sendSlackResponse(response_url, {
        response_type: 'ephemeral',
        text: '❌ Task creation is not available. Please make sure your organization has Slack integration enabled.'
      });
      return;
    }

    const accessToken = organization.getSlackAccessToken();
    if (!accessToken) {
      await sendSlackResponse(response_url, {
        response_type: 'ephemeral',
        text: '❌ Slack integration is not properly configured.'
      });
      return;
    }

    if (!trigger_id) {
      await sendSlackResponse(response_url, {
        response_type: 'ephemeral',
        text: '❌ Unable to open task creation form. Please try again.'
      });
      return;
    }

    const modalView = createTaskModalView(organization._id);

    const modalResponse = await axios.post('https://slack.com/api/views.open', {
      trigger_id: trigger_id,
      view: modalView
    }, {
      headers: { Authorization: `Bearer ${accessToken}` }
    });


    if (!modalResponse.data.ok) {
      console.error('Slack API error:', modalResponse.data.error);
      await sendSlackResponse(response_url, {
        response_type: 'ephemeral',
        text: `❌ Error opening task form: ${modalResponse.data.error}`
      });
      return;
    }

    await sendSlackResponse(response_url, {
      response_type: 'ephemeral',
      text: '✅ Task creation form opened successfully!'
    });

  } catch (error) {
    console.error('Async slash command processing error:', error);
    try {
      await sendSlackResponse(commandData.response_url, {
        response_type: 'ephemeral',
        text: '❌ Error processing slash command. Please try again or contact support.'
      });
    } catch (responseError) {
      console.error('Error sending error response:', responseError);
    }
  }
};

const sendSlackResponse = async (responseUrl, responseData) => {
  try {
    const response = await axios.post(responseUrl, responseData, {
      headers: {
        'Content-Type': 'application/json'
      }
    });
  } catch (error) {
    console.error('Error sending Slack response:', error);
  }
};

const handleInteractiveComponents = async (req, res) => {
  try {
    let payload;
    if (req.body.payload && typeof req.body.payload === 'object') {
      payload = req.body.payload;
    } else if (typeof req.body.payload === 'string') {
      payload = JSON.parse(req.body.payload);
    } else if (typeof req.body === 'string') {
      payload = JSON.parse(req.body);
    } else {
      payload = req.body;
    }
    
    
    if (payload.type === 'view_submission' && payload.view.callback_id === 'task_creation_modal') {
      return await handleTaskModalSubmission(payload, res);
    }

    if (payload.type === 'block_actions') {
      return await handleBlockActions(payload, res);
    }

    res.status(200).json({ success: true });

  } catch (error) {
    console.error('Interactive components error:', error);
    res.status(200).json({
      response_action: 'errors',
      errors: {
        title_input: 'Error processing form submission. Please try again.'
      }
    });
  }
};

const handleBlockActions = async (payload, res) => {
  try {
    const { actions, user, team } = payload;
    
    for (const action of actions) {
      if (action.action_id === 'claim_task') {
        const actionData = JSON.parse(action.value);
        const { taskId, organizationId } = actionData;
        
        // Find the user by Slack user ID first
        const User = require('../models/User');
        let userDoc = await User.findOne({ 
          'slack_user_id': user.id
        });
        
        // If not found by slack_user_id, try to find by Slack username
        if (!userDoc) {
          userDoc = await User.findOne({ 
            username: user.username,
            'organizations.organization_id': organizationId
          });
          
          if (userDoc) {
            // Link the Slack user ID to this user
            userDoc.slack_user_id = user.id;
            await userDoc.save();
          }
        }
        
        if (!userDoc) {
          return res.status(200).json({
            response_type: 'ephemeral',
            text: `User not found. Please ensure you are a member of this organization. Your Slack username is: ${user.username}`
          });
        }

        // Check if user is member of the organization
        const isMember = userDoc.organizations.some(org => 
          org.organization_id.toString() === organizationId
        );
        
        if (!isMember) {
          return res.status(200).json({
            response_type: 'ephemeral',
            text: 'You are not a member of this organization.'
          });
        }

        // Get organization's Slack access token
        const Organization = require('../models/Organization');
        const organization = await Organization.findById(organizationId).select('+integrations.slack.access_token');
        
        if (!organization || !organization.isSlackActive()) {
          return res.status(200).json({
            response_type: 'ephemeral',
            text: 'Slack integration not active for this organization.'
          });
        }

        const accessToken = organization.getSlackAccessToken();
        if (!accessToken) {
          return res.status(200).json({
            response_type: 'ephemeral',
            text: 'Slack access token not available.'
          });
        }

        // Directly call the claim task logic instead of making HTTP request
        const Task = require('../models/Task');
        
        const task = await Task.findById(taskId);
        if (!task) {
          return res.status(200).json({
            response_type: 'ephemeral',
            text: 'Task not found.'
          });
        }

        // Check if user is already assigned
        if (task.assigned_to && task.assigned_to.includes(userDoc._id)) {
          return res.status(200).json({
            response_type: 'ephemeral',
            text: 'You are already assigned to this task.'
          });
        }

        // Add user to assignees
        if (!task.assigned_to) {
          task.assigned_to = [];
        }
        task.assigned_to.push(userDoc._id);
        await task.save();

        // Populate assignee info
        await task.populate('assigned_to', 'first_name last_name username email');

        // Update the original message to remove the claim button and show the new assignee
        const originalMessage = payload.message;
        const updatedBlocks = originalMessage.blocks.map(block => {
          if (block.type === 'actions') {
            // Remove the claim task button
            const updatedElements = block.elements.filter(element => 
              element.action_id !== 'claim_task'
            );
            return {
              ...block,
              elements: updatedElements
            };
          }
          if (block.type === 'section' && block.fields) {
            // Update the assignee field
            const updatedFields = block.fields.map(field => {
              if (field.text && field.text.includes('*Assignee:*')) {
                const assigneeNames = task.assigned_to.map(assignee => {
                  const username = assignee.username || '';
                  // Show only @username if available, otherwise show name
                  return username ? `@${username}` : `${assignee.first_name} ${assignee.last_name}`;
                }).join(', ');
                return {
                  ...field,
                  text: `*Assignee:* ${assigneeNames}`
                };
              }
              return field;
            });
            return {
              ...block,
              fields: updatedFields
            };
          }
          return block;
        });

        // Update the message in Slack
        const axios = require('axios');
        try {
          await axios.post('https://slack.com/api/chat.update', {
            channel: payload.channel.id,
            ts: payload.message.ts,
            blocks: updatedBlocks
          }, {
            headers: {
              'Authorization': `Bearer ${accessToken}`,
              'Content-Type': 'application/json'
            }
          });
        } catch (slackError) {
          console.error('Error updating Slack message:', slackError.response?.data || slackError.message);
        }

        return res.status(200).json({
          response_type: 'ephemeral',
          text: `✅ Task claimed successfully! You are now assigned to this task.`
        });
      }
    }

    res.status(200).json({ success: true });
  } catch (error) {
    console.error('Block actions error:', error);
    res.status(200).json({
      response_type: 'ephemeral',
      text: `Error processing action: ${error.message}`
    });
  }
};

const handleTaskModalSubmission = async (payload, res) => {
  try {
    const { view, user } = payload;
    const values = view.state.values;
    
    const taskData = {
      title: values.title_input?.title?.value || '',
      description: values.description_input?.description?.value || '',
      priority: values.priority_input?.priority?.selected_option?.value || 'medium',
      type: values.type_input?.type?.selected_option?.value || 'task',
      due_date: values.due_date_input?.due_date?.selected_date || null,
      start_date: values.start_date_input?.start_date?.selected_date || null
    };

    if (!taskData.title.trim()) {
      return res.json({
        response_action: 'errors',
        errors: {
          title_input: 'Task title is required'
        }
      });
    }

    const organization = await Organization.findOne({ 
      'integrations.slack.team_id': user.team_id,
      'integrations.slack.is_active': true
    });

    if (!organization) {
      return res.json({
        response_action: 'errors',
        errors: {
          title_input: 'Organization not found or Slack not integrated'
        }
      });
    }

    const accessToken = organization.getSlackAccessToken();
    let userEmail = null;
    
    try {
      const userInfoResponse = await axios.get(`https://slack.com/api/users.info?user=${user.id}`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      
      if (userInfoResponse.data.ok && userInfoResponse.data.user.profile.email) {
        userEmail = userInfoResponse.data.user.profile.email;
      }
    } catch (error) {
    }

    let userRecord = null;
    if (userEmail) {
      userRecord = await User.findOne({ 
        email: userEmail,
        'organizations.organization_id': organization._id
      });
      
      if (userRecord) {
        if (!userRecord.slack_user_id) {
          userRecord.slack_user_id = user.id;
          await userRecord.save();
        }
      }
    }

    if (!userRecord && user.username) {
      userRecord = await User.findOne({ 
        username: user.username,
        'organizations.organization_id': organization._id
      });
      
      if (userRecord) {
        if (!userRecord.slack_user_id) {
          userRecord.slack_user_id = user.id;
          await userRecord.save();
        }
      }
    }

    if (!userRecord) {
      return res.json({
        response_action: 'errors',
        errors: {
          title_input: `User not found. Please ensure you use the same email (${userEmail || 'not available'}) or username (${user.username}) in Slack and our application.`
        }
      });
    }

    const Task = require('../models/Task');
    const task = new Task({
      title: taskData.title.trim(),
      description: taskData.description.trim() || undefined,
      organization_id: organization._id,
      created_by: userRecord._id,
      assigned_to: [],
      priority: taskData.priority,
      type: taskData.type,
      start_date: taskData.start_date ? new Date(taskData.start_date) : undefined,
      due_date: taskData.due_date ? new Date(taskData.due_date) : undefined,
      status: 'todo'
    });

    await task.save();

    await task.populate([
      { path: 'created_by', select: 'first_name last_name username email' }
    ]);

    const ActivityLog = require('../models/ActivityLog');
    await ActivityLog.logActivity({
      organization_id: organization._id,
      user_id: userRecord._id,
      action: 'created',
      entity_type: 'task',
      entity_id: task._id,
      entity_name: task.title,
      metadata: { source: 'slack_slash_command' }
    });

    try {
      const SlackNotificationService = require('../services/slackNotificationService');
      await SlackNotificationService.sendTaskNotification(
        organization._id,
        task._id,
        'task_created'
      );
    } catch (slackError) {
      console.error('Slack notification error:', slackError);
    }

    res.json({
      response_action: 'clear'
    });

  } catch (error) {
    res.json({
      response_action: 'errors',
      errors: {
        title_input: 'Error creating task. Please try again.'
      }
    });
  }
};

const createTaskModalView = (organizationId) => {
  return {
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
};

const testSlashCommand = async (req, res) => {
  try {
    
    res.json({
      success: true,
      message: 'Test endpoint working',
      data: {
        headers: req.headers,
        body: req.body,
        query: req.query,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Test endpoint error:', error);
    res.status(500).json({
      success: false,
      message: 'Test endpoint error',
      error: error.message
    });
  }
};

const handleSlashCommandMinimal = async (req, res) => {
  
  res.status(200).json({
    response_type: 'ephemeral',
    text: '✅ Minimal slash command working!'
  });
};

module.exports = {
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
  testSlashCommand,
  handleSlashCommandMinimal
};
