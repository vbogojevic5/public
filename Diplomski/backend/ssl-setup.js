const https = require('https');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const connectDB = require('./config/database');
const authRoutes = require('./routes/auth');
const organizationRoutes = require('./routes/organization');
const projectRoutes = require('./routes/project');
const taskRoutes = require('./routes/task');
const teamRoutes = require('./routes/team');
const organizationInvitationRoutes = require('./routes/organizationInvitation');
const userRoutes = require('./routes/user');
const notificationRoutes = require('./routes/notification');
const slackRoutes = require('./routes/slack');

const app = express();
const PORT = process.env.PORT || 5000;
const HTTPS_PORT = process.env.HTTPS_PORT || 5443;

// Connect to database
connectDB();

// CORS configuration
const corsOptions = {
  origin: process.env.FRONTEND_URL || 'http://localhost:4200',
  credentials: true,
  optionsSuccessStatus: 200
};
app.use(cors(corsOptions));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/organizations', organizationRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/teams', teamRoutes);
app.use('/api/invitations', organizationInvitationRoutes);
app.use('/api/users', userRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/slack', slackRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ message: 'Server is running!' });
});

// Create self-signed certificate for development
const createSelfSignedCert = () => {
  const { execSync } = require('child_process');
  
  try {
    // Check if certificates already exist
    if (fs.existsSync('./cert.pem') && fs.existsSync('./key.pem')) {
      console.log('SSL certificates already exist');
      return;
    }

    console.log('Creating self-signed SSL certificate...');
    execSync('openssl req -x509 -newkey rsa:4096 -keyout key.pem -out cert.pem -days 365 -nodes -subj "/C=US/ST=State/L=City/O=Organization/CN=localhost"', { stdio: 'inherit' });
    console.log('SSL certificate created successfully');
  } catch (error) {
    console.error('Error creating SSL certificate:', error.message);
    console.log('Please install OpenSSL or use ngrok instead');
  }
};

// Start HTTP server
app.listen(PORT, () => {
  console.log(`HTTP Server is running on port ${PORT}`);
});

// Start HTTPS server if certificates exist
if (fs.existsSync('./cert.pem') && fs.existsSync('./key.pem')) {
  const options = {
    key: fs.readFileSync('./key.pem'),
    cert: fs.readFileSync('./cert.pem')
  };

  https.createServer(options, app).listen(HTTPS_PORT, () => {
    console.log(`HTTPS Server is running on port ${HTTPS_PORT}`);
    console.log(`Use: https://localhost:${HTTPS_PORT} for Slack integration`);
  });
} else {
  console.log('No SSL certificates found. Creating self-signed certificate...');
  createSelfSignedCert();
  
  // Try to start HTTPS server after creating certificates
  setTimeout(() => {
    if (fs.existsSync('./cert.pem') && fs.existsSync('./key.pem')) {
      const options = {
        key: fs.readFileSync('./key.pem'),
        cert: fs.readFileSync('./cert.pem')
      };

      https.createServer(options, app).listen(HTTPS_PORT, () => {
        console.log(`HTTPS Server is running on port ${HTTPS_PORT}`);
        console.log(`Use: https://localhost:${HTTPS_PORT} for Slack integration`);
      });
    }
  }, 2000);
}
