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

## Getting Started

### Backend

1. Navigate to `backend/` directory
2. Install dependencies: `npm install`
3. Set up `.env` file (see `.env.example`)
4. Set up PostgreSQL database
5. Run migrations: `npm run prisma:migrate`
6. Start server: `npm run dev`

### Web Admin

1. Navigate to `web-admin/` directory
2. Install dependencies: `npm install`
3. Set up `.env` file with `VITE_API_BASE_URL`
4. Start dev server: `npm run dev`

### Mobile App

1. Navigate to `mobile/` directory
2. Install dependencies: `npm install`
3. Start Expo: `npx expo start`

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
