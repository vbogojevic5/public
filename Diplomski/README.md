# Team Management System

A full-stack web application for team management with user authentication, built with Node.js, Express, MongoDB, and Angular.

**⚠️ Note:** This application is not fully finished and is still under development. Some features may be incomplete or non-functional.

## Features

- User authentication (login/register)
- JWT-based authentication with secure token storage
- User roles and organization management
- Responsive design with Tailwind CSS
- Prepared for future modules (projects, tasks, Slack integration)

## Technology Stack

### Backend
- **Node.js** with Express.js
- **MongoDB** with Mongoose ODM
- **JWT** for authentication
- **bcryptjs** for password hashing
- **CORS** for cross-origin requests

### Frontend
- **Angular 16**
- **TypeScript**
- **RxJS** for reactive programming

## Project Structure

```
team-management-system/
├── backend/
│   ├── config/
│   │   └── database.js
│   ├── controllers/
│   │   └── authController.js
│   ├── middlewares/
│   │   └── auth.js
│   ├── models/
│   │   ├── User.js
│   │   └── Organization.js
│   ├── routes/
│   │   └── auth.js
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── components/
│   │   │   │   ├── login/
│   │   │   │   └── register/
│   │   │   ├── services/
│   │   │   │   └── auth.service.ts
│   │   │   ├── app.component.*
│   │   │   ├── app.module.ts
│   │   │   └── app-routing.module.ts
│   │   ├── styles.css
│   │   ├── index.html
│   │   └── main.ts
│   ├── package.json
│   ├── angular.json
│   └── tsconfig.json
└── README.md
```

## Prerequisites

Before running this application, make sure you have the following installed:

- **Node.js** (v16 or higher)
- **npm** (v8 or higher)
- **MongoDB** (running locally or MongoDB Atlas)
- **Angular CLI** (v16 or higher)

## Installation & Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd team-management-system
```

### 2. Backend Setup

Navigate to the backend directory and install dependencies:

```bash
cd backend
npm install
```

Create a `.env` file in the backend directory:

```bash
# backend/.env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/team-management
JWT_SECRET=your_super_secret_jwt_key_here
```

**Important:** Replace `your_super_secret_jwt_key_here` with a strong, random secret key for JWT token signing.

### 3. Frontend Setup

Navigate to the frontend directory and install dependencies:

```bash
cd ../frontend
npm install
```

### 4. Database Setup

Make sure MongoDB is running on your system:

- **Local MongoDB:** Ensure MongoDB service is running
- **MongoDB Atlas:** Use your connection string in the `.env` file

### 5. Initial User Setup

**Important:** Before using the application, you need to import the admin user into the database.

1. Use the `test-data-users.json` file to import the admin user directly into MongoDB:
   ```bash
   # Using mongoimport (if MongoDB tools are installed)
   mongoimport --uri="your_mongodb_connection_string" --collection=users --file=test-data-users.json --jsonArray
   
   # Or using MongoDB Compass: Import the test-data-users.json file into the 'users' collection
   ```

2. The admin user credentials from `test-data-users.json`:
   - **Email:** admin@face2face.com
   - **Username:** admin
   - **Password:** admin123

3. **All other users** should be created through the registration process in the application.

**Note:** This application is not fully finished and is still under development. Some features may be incomplete or non-functional.

## Running the Application

### 1. Start the Backend Server

```bash
cd backend
npm run dev
```

The backend server will start on `http://localhost:5000`

### 2. Start the Frontend Development Server

In a new terminal window:

```bash
cd frontend
ng serve
```

The frontend application will start on `http://localhost:4200`

## API Endpoints

### Authentication Routes

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/auth/register` | Register a new user | No |
| POST | `/api/auth/login` | Login user | No |
| POST | `/api/auth/logout` | Logout user | Yes |
| GET | `/api/auth/profile` | Get user profile | Yes |

### Request/Response Examples

#### Register User
```bash
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123",
  "organizationName": "Acme Corp"
}
```

#### Login User
```bash
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}
```

## Security Features

- **Password Hashing:** All passwords are hashed using bcryptjs
- **JWT Tokens:** Secure authentication using JSON Web Tokens
- **Token Storage:** JWT tokens are stored in memory (not localStorage) for enhanced security
- **Input Validation:** Server-side validation for all user inputs
- **CORS Protection:** Configured CORS for secure cross-origin requests

## User Model

The User model includes the following fields:

- `name` (String, required): User's full name
- `email` (String, required, unique): User's email address
- `password` (String, required): Hashed password
- `role` (String): User role (admin, manager, member)
- `organizationId` (ObjectId): Reference to organization
- `isTeamManager` (Boolean): Whether user is a team manager
- `tokens` (Array): Array of active JWT tokens

## Future Enhancements

This application is designed to be extensible. Future modules will include:

- **Projects Management:** Create and manage projects
- **Task Management:** Assign and track tasks
- **Slack Integration:** Connect with Slack workspaces
- **Team Collaboration:** Real-time collaboration features
- **Reporting & Analytics:** Team performance metrics

## Development Notes

- The application uses reactive forms for better form validation
- All API calls are handled through Angular services
- The UI is fully responsive and mobile-friendly
- Error handling is implemented on both frontend and backend
- The codebase follows Angular and Node.js best practices

## Troubleshooting

### Common Issues

1. **MongoDB Connection Error:**
   - Ensure MongoDB is running
   - Check the connection string in `.env` file

2. **CORS Issues:**
   - Verify the backend CORS configuration
   - Check if the frontend URL is allowed

3. **JWT Token Issues:**
   - Ensure JWT_SECRET is set in `.env` file
   - Check token expiration settings

4. **Angular Build Issues:**
   - Clear node_modules and reinstall: `rm -rf node_modules && npm install`
   - Update Angular CLI: `npm install -g @angular/cli@latest`

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.
