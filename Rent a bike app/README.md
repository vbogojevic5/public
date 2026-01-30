# Rent a Bike - Bicycle Rental Application (NOTE: UNFINISHED PROJECT)

A full-stack bicycle rental application with mobile app (React Native), web admin panel (React), and backend API (Node.js/Express/TypeScript).

## Project Structure

```
rent-a-bike-app/
├── backend/          # Node.js/Express API
├── mobile/            # React Native mobile app
├── web-admin/         # React web admin panel
└── shared/            # Shared TypeScript types
```

## Prerequisites

- **Node.js** (v18 or higher)
- **PostgreSQL** (v12 or higher)
- **npm** or **yarn**
- **Expo CLI** (for mobile app) - `npm install -g expo-cli` (optional)

## Getting Started

### 1. Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   - Copy `.env.example` to `.env` (if it exists)
   - Or create a `.env` file with the following variables:
     ```env
     NODE_ENV=development
     PORT=5000
     DATABASE_URL=postgresql://user:password@localhost:5432/rent_a_bike
     JWT_SECRET=your-secret-key-min-32-characters
     JWT_ACCESS_EXPIRES_IN=30m
     JWT_REFRESH_EXPIRES_IN=7d
     JWT_REFRESH_SECRET=your-refresh-secret-min-32-characters
     BCRYPT_ROUNDS=12
     CORS_ORIGIN_MOBILE=http://localhost:19006
     CORS_ORIGIN_WEB=http://localhost:5173
     UPLOAD_DIR=./uploads
     ```

4. Set up PostgreSQL database:
   - Create a new database: `createdb rent_a_bike` (or use pgAdmin)
   - Make sure PostgreSQL is running

5. Generate Prisma client:
   ```bash
   npm run prisma:generate
   ```

6. Run database migrations:
   ```bash
   npm run prisma:migrate
   ```

7. (Optional) Create an admin user:
   ```bash
   npm run create-admin
   ```

8. Start the development server:
   ```bash
   npm run dev
   ```

   The backend API will be available at `http://localhost:5000`
   - API endpoints: `http://localhost:5000/api`
   - Health check: `http://localhost:5000/health`

### 2. Web Admin Panel Setup

1. Navigate to the web-admin directory:
   ```bash
   cd web-admin
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   - Create a `.env` file:
     ```env
     VITE_API_BASE_URL=http://localhost:5000/api
     ```

4. Start the development server:
   ```bash
   npm run dev
   ```

   The admin panel will be available at `http://localhost:5173`

5. Login with admin credentials (created in backend setup step 7)

### 3. Mobile App Setup

1. Navigate to the mobile directory:
   ```bash
   cd mobile
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables (optional, defaults to localhost):
   - Create a `.env` file:
     ```env
     EXPO_PUBLIC_API_URL=http://localhost:5000/api
     ```
   - For physical device testing, use your computer's IP address:
     ```env
     EXPO_PUBLIC_API_URL=http://192.168.1.XXX:5000/api
     ```

4. Start Expo development server:
   ```bash
   npm start
   # or
   npx expo start
   ```

5. Run on your preferred platform:
   - **Web**: Press `w` in the terminal or visit the URL shown
   - **Android**: Press `a` (requires Android emulator or device)
   - **iOS**: Press `i` (requires iOS simulator or device)
   - **Physical device**: Scan the QR code with Expo Go app

## Running All Services

### Option 1: Manual (Recommended for Development)

Open three terminal windows:

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 - Web Admin:**
```bash
cd web-admin
npm run dev
```

**Terminal 3 - Mobile:**
```bash
cd mobile
npm start
```

### Option 2: Using the Python Script

If you have Python installed, you can use the provided script:

```bash
python run_all.py
```

This will start all three services simultaneously.

## Default Ports

- **Backend API**: `http://localhost:5000`
- **Web Admin**: `http://localhost:5173`
- **Mobile (Expo)**: `http://localhost:19000` (Metro bundler)

## Troubleshooting

### Backend Issues

- **Database connection error**: Make sure PostgreSQL is running and the `DATABASE_URL` in `.env` is correct
- **Port already in use**: Change the `PORT` in `.env` or stop the process using port 5000
- **Migration errors**: Run `npm run prisma:generate` before migrations

### Web Admin Issues

- **API connection error**: Verify `VITE_API_BASE_URL` in `.env` matches your backend URL
- **CORS errors**: Check backend `CORS_ORIGIN_WEB` includes `http://localhost:5173`

### Mobile App Issues

- **Cannot connect to API**: 
  - For emulator: Use `http://localhost:5000/api`
  - For physical device: Use your computer's IP address (e.g., `http://192.168.1.XXX:5000/api`)
  - Make sure your phone and computer are on the same network
- **Camera/GPS not working**: These features only work on physical devices or emulators, not in web mode
- **Expo Go app issues**: Make sure you're using the latest version of Expo Go from the app store

## Features

- User authentication and authorization
- Bike management
- Rental system with QR code scanning
- Reservations
- Parking zone management
- Problem reporting
- Chat system
- Payment processing
- Credit system
- Real-time updates (Socket.io)
- Admin dashboard

## Technology Stack

- **Backend**: Node.js, Express, TypeScript, PostgreSQL, Prisma
- **Mobile**: React Native, Expo
- **Web Admin**: React, TypeScript, Vite
- **Real-time**: Socket.io
- **Authentication**: JWT with refresh tokens

## License

ISC
