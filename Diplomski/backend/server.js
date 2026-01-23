const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const swaggerUi = require('swagger-ui-express');
const swaggerSpecs = require('./config/swagger');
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
const systemRoutes = require('./routes/system');

// Import register controller directly
const { register } = require('./controllers/authController');

const app = express();
const PORT = process.env.PORT || 5000;

// Connect to database
connectDB();

// CORS configuration
const corsOptions = {
  origin: process.env.FRONTEND_URL || 'http://localhost:4200',
  credentials: true,
  optionsSuccessStatus: 200,
  allowedHeaders: ['Content-Type', 'Authorization', 'Cookie'],
  exposedHeaders: ['Set-Cookie']
};
app.use(cors(corsOptions));

// Cookie parsing middleware (must be before other middleware)
app.use(cookieParser());

app.use('/api/slack/commands', express.raw({ type: 'application/x-www-form-urlencoded' }));
app.use('/api/slack/interactions', express.raw({ type: 'application/x-www-form-urlencoded' }));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Register endpoint at root level
/**
 * @swagger
 * /api/register:
 *   post:
 *     summary: Register user
 *     description: Register a new user account
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - first_name
 *               - last_name
 *               - email
 *               - password
 *             properties:
 *               first_name:
 *                 type: string
 *                 description: User first name
 *               last_name:
 *                 type: string
 *                 description: User last name
 *               username:
 *                 type: string
 *                 description: Username (optional)
 *               email:
 *                 type: string
 *                 format: email
 *                 description: User email address
 *               password:
 *                 type: string
 *                 minLength: 6
 *                 description: User password
 *               date_of_birth:
 *                 type: string
 *                 format: date
 *                 description: User date of birth
 *               phone_number:
 *                 type: string
 *                 description: User phone number
 *               department:
 *                 type: string
 *                 description: User department
 *               position:
 *                 type: string
 *                 description: User position
 *     responses:
 *       201:
 *         description: Registration successful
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
 *                     user:
 *                       $ref: '#/components/schemas/User'
 *       400:
 *         description: Bad request
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
app.post('/api/register', register);

app.use('/api/auth', authRoutes);
app.use('/api/organizations', organizationRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/teams', teamRoutes);
app.use('/api/invitations', organizationInvitationRoutes);
app.use('/api/users', userRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/slack', slackRoutes);
app.use('/api/system', systemRoutes);

// Swagger documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpecs, {
  explorer: true,
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'Team Management API Documentation'
}));

// Health check endpoint
/**
 * @swagger
 * /api/health:
 *   get:
 *     summary: Health check
 *     description: Check if the server is running
 *     tags: [System]
 *     responses:
 *       200:
 *         description: Server is running
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Server is running!"
 */
app.get('/api/health', (req, res) => {
  res.json({ message: 'Server is running!' });
});

// Schedule notification checks
const NotificationService = require('./services/notificationService');

// Run notification checks every hour
setInterval(async () => {
  try {
    await NotificationService.runNotificationChecks();
  } catch (error) {
    console.error('Error running scheduled notification checks:', error);
  }
}, 60 * 60 * 1000); // 1 hour

// Run initial check after 5 minutes
setTimeout(async () => {
  try {
    await NotificationService.runNotificationChecks();
  } catch (error) {
    console.error('Error running initial notification checks:', error);
  }
}, 5 * 60 * 1000); // 5 minutes

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
