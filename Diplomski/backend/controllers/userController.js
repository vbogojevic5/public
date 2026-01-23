const User = require('../models/User');

// Get user profile
const getUserProfile = async (req, res) => {
  try {
    const { user_id } = req.user;
    
    const user = await User.findById(user_id)
      .select('-password -tokens')
      .populate('organizations.organization_id', 'name description')
      .populate('settings.active_organization_id', 'name description');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: { user }
    });
  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching user profile',
      error: error.message
    });
  }
};

// Set active organization
const setActiveOrganization = async (req, res) => {
  try {
    const { user_id } = req.user;
    const { organization_id } = req.body;

    if (!organization_id) {
      return res.status(400).json({
        success: false,
        message: 'Organization ID is required'
      });
    }

    const user = await User.findById(user_id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Set active organization
    await user.setActiveOrganization(organization_id);

    // Generate new token with updated active_organization_id
    const token = await user.generateAuthToken();

    res.json({
      success: true,
      message: 'Active organization updated successfully',
      data: { 
        token,
        active_organization_id: organization_id
      }
    });
  } catch (error) {
    console.error('Set active organization error:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Error setting active organization',
      error: error.message
    });
  }
};

// Update user settings
const updateUserSettings = async (req, res) => {
  try {
    const { user_id } = req.user;
    const { theme, notifications } = req.body;

    const user = await User.findById(user_id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Update settings
    if (!user.settings) {
      user.settings = {};
    }

    if (theme) {
      user.settings.theme = theme;
    }

    if (notifications) {
      user.settings.notifications = {
        ...user.settings.notifications,
        ...notifications
      };
    }

    await user.save();

    res.json({
      success: true,
      message: 'Settings updated successfully',
      data: { settings: user.settings }
    });
  } catch (error) {
    console.error('Update user settings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating settings',
      error: error.message
    });
  }
};

// Save canvas
const saveCanvas = async (req, res) => {
  try {
    const { user_id } = req.user;
    const { name, blocks, connections, canvasOffset, scale } = req.body;

    if (!name || !blocks || !connections) {
      return res.status(400).json({
        success: false,
        message: 'Canvas name, blocks, and connections are required'
      });
    }

    const user = await User.findById(user_id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Create new canvas object (Mongoose will auto-generate _id)
    const canvasData = {
      name: name.trim(),
      blocks: Array.isArray(blocks) ? blocks : [],
      connections: Array.isArray(connections) ? connections : [],
      canvasOffset: canvasOffset || { x: 0, y: 0 },
      scale: scale || 1
    };

    // Add canvas to user's canvases array
    user.canvases.push(canvasData);
    await user.save();

    const savedCanvas = user.canvases[user.canvases.length - 1];

    res.status(201).json({
      success: true,
      message: 'Canvas saved successfully',
      data: { canvas: savedCanvas }
    });
  } catch (error) {
    console.error('Save canvas error:', error);
    res.status(500).json({
      success: false,
      message: 'Error saving canvas',
      error: error.message
    });
  }
};

// Get all canvases for user
const getCanvases = async (req, res) => {
  try {
    const { user_id } = req.user;

    const user = await User.findById(user_id).select('canvases');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: { canvases: user.canvases || [] }
    });
  } catch (error) {
    console.error('Get canvases error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching canvases',
      error: error.message
    });
  }
};

// Get single canvas by ID
const getCanvas = async (req, res) => {
  try {
    const { user_id } = req.user;
    const { canvasId } = req.params;

    const user = await User.findById(user_id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const canvas = user.canvases.id(canvasId);
    if (!canvas) {
      return res.status(404).json({
        success: false,
        message: 'Canvas not found'
      });
    }

    res.json({
      success: true,
      data: { canvas }
    });
  } catch (error) {
    console.error('Get canvas error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching canvas',
      error: error.message
    });
  }
};

// Update canvas
const updateCanvas = async (req, res) => {
  try {
    const { user_id } = req.user;
    const { canvasId } = req.params;
    const { name, blocks, connections, canvasOffset, scale } = req.body;

    if (!name || !blocks || !connections) {
      return res.status(400).json({
        success: false,
        message: 'Canvas name, blocks, and connections are required'
      });
    }

    const user = await User.findById(user_id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const canvas = user.canvases.id(canvasId);
    if (!canvas) {
      return res.status(404).json({
        success: false,
        message: 'Canvas not found'
      });
    }

    // Update canvas data
    canvas.name = name.trim();
    canvas.blocks = Array.isArray(blocks) ? blocks : [];
    canvas.connections = Array.isArray(connections) ? connections : [];
    canvas.canvasOffset = canvasOffset || { x: 0, y: 0 };
    canvas.scale = scale || 1;
    canvas.updated_at = new Date();

    await user.save();

    res.json({
      success: true,
      message: 'Canvas updated successfully',
      data: { canvas }
    });
  } catch (error) {
    console.error('Update canvas error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating canvas',
      error: error.message
    });
  }
};

// Delete canvas
const deleteCanvas = async (req, res) => {
  try {
    const { user_id } = req.user;
    const { canvasId } = req.params;

    const user = await User.findById(user_id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const canvas = user.canvases.id(canvasId);
    if (!canvas) {
      return res.status(404).json({
        success: false,
        message: 'Canvas not found'
      });
    }

    // Use pull to remove the subdocument by ID
    user.canvases.pull(canvasId);
    await user.save();

    res.json({
      success: true,
      message: 'Canvas deleted successfully'
    });
  } catch (error) {
    console.error('Delete canvas error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting canvas',
      error: error.message
    });
  }
};

module.exports = {
  getUserProfile,
  setActiveOrganization,
  updateUserSettings,
  saveCanvas,
  getCanvases,
  getCanvas,
  updateCanvas,
  deleteCanvas
};
