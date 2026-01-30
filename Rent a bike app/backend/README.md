# Rent a Bike - Backend API

Backend API for the bicycle rental application built with Node.js, Express, TypeScript, and PostgreSQL.

## Features

- User authentication (JWT with refresh tokens)
- Bike management (CRUD operations)
- Rental system (start/end rentals with QR codes)
- Reservations
- Parking zone management
- Problem reporting
- Chat system
- Payment processing (Stripe integration ready)
- Credit system
- Real-time updates (Socket.io)
- Admin panel endpoints

## Prerequisites

- Node.js (v18 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

## Installation

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your configuration
```

3. Set up the database:
```bash
# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate
```

4. Start the development server:
```bash
npm run dev
```

## Environment Variables

See `.env.example` for all required environment variables.

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/refresh-token` - Refresh access token
- `POST /api/auth/change-password` - Change password
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/me` - Update user profile

### Bikes
- `GET /api/bikes` - Get all bikes (with filters)
- `GET /api/bikes/nearby` - Get nearby bikes
- `GET /api/bikes/:id` - Get bike by ID
- `POST /api/bikes` - Create bike (admin only)
- `PUT /api/bikes/:id` - Update bike (admin only)
- `PATCH /api/bikes/:id/status` - Update bike status (admin only)

### Rentals
- `POST /api/rentals/start` - Start rental
- `GET /api/rentals/active` - Get active rental
- `POST /api/rentals/end` - End rental
- `GET /api/rentals/history` - Get rental history

### Reservations
- `POST /api/reservations` - Create reservation
- `GET /api/reservations/active` - Get active reservation
- `DELETE /api/reservations/:id` - Cancel reservation
- `POST /api/reservations/:id/convert` - Convert reservation to rental

### Parking Zones
- `GET /api/parking-zones` - Get all parking zones
- `GET /api/parking-zones/nearest` - Get nearest parking zones
- `POST /api/parking-zones/validate` - Validate location
- `POST /api/parking-zones` - Create zone (admin only)
- `PUT /api/parking-zones/:id` - Update zone (admin only)
- `DELETE /api/parking-zones/:id` - Delete zone (admin only)

### Problem Reports
- `POST /api/problems` - Report problem
- `GET /api/problems` - Get user's reports
- `GET /api/problems/all` - Get all reports (admin)
- `PATCH /api/problems/:id/status` - Update report status (admin)

### Messages
- `POST /api/messages` - Send message
- `GET /api/messages` - Get messages
- `GET /api/messages/unread-count` - Get unread count
- `GET /api/messages/all` - Get all user messages (admin)
- `POST /api/messages/:userId` - Send admin message

### Payments
- `POST /api/payments/add-method` - Add payment method
- `GET /api/payments/methods` - Get payment methods
- `POST /api/payments/process` - Process payment
- `POST /api/payments/credits/deposit` - Deposit credits
- `GET /api/payments/credits/balance` - Get credit balance

### Notifications
- `GET /api/notifications` - Get notifications
- `PATCH /api/notifications/:id/read` - Mark as read
- `DELETE /api/notifications/:id` - Delete notification

### Admin
- `GET /api/admin/statistics` - Get statistics
- `GET /api/admin/users` - Get all users
- `PATCH /api/admin/users/:id/status` - Update user status
- `GET /api/admin/bikes/locations` - Get all bike locations

## Socket.io Events

### Client to Server
- `bike:location-update` - Update bike location (admin only)
- `bike:status-change` - Change bike status (admin only)

### Server to Client
- `bike:location-updated` - Bike location updated
- `bike:status-changed` - Bike status changed
- `rental:started` - Rental started
- `rental:ended` - Rental ended
- `notification:new` - New notification
- `message:new` - New message
- `reservation:expiring` - Reservation expiring

## Development

```bash
# Run in development mode
npm run dev

# Build for production
npm run build

# Run production build
npm start
```

## Database

The project uses Prisma ORM. To work with the database:

```bash
# Generate Prisma client
npm run prisma:generate

# Create a new migration
npm run prisma:migrate

# Open Prisma Studio (database GUI)
npm run prisma:studio
```

## Security

- JWT authentication with refresh tokens
- Password hashing with bcrypt
- Rate limiting on all endpoints
- Input validation with Zod
- CORS configuration
- Helmet.js for security headers
- SQL injection prevention (Prisma ORM)

## License

ISC
