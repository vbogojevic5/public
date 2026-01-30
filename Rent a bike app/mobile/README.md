# Rent a Bike - Mobile App

React Native mobile application built with Expo.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create `.env` file:
```
EXPO_PUBLIC_API_URL=http://localhost:5000/api
```

3. Start the development server:
```bash
npm start
```

## Testing on PC

### Option 1: Expo Web (Easiest)
```bash
npm run web
```
- Opens in browser at http://localhost:19006
- Limited native features (no camera, GPS simulation only)
- Good for UI testing

### Option 2: Android Emulator (Full Features)
1. Install Android Studio
2. Create an Android Virtual Device (AVD)
3. Start emulator
4. Run: `npm run android`
- Full native features
- Best for testing camera, GPS, etc.

### Option 3: Physical Device
1. Install Expo Go app on your phone
2. Scan QR code from `npm start`
- Full native features
- Real device testing

## Features Implemented (Phase 1)

- ✅ Login/Register screens
- ✅ Map screen with bike markers
- ✅ Active rental screen with timer
- ✅ Rental history
- ✅ Profile screen
- ✅ Authentication flow
- ✅ API integration

## Next Steps

- QR code scanner for starting rentals
- End rental flow with photo capture
- Reservations
- Problem reporting
- Chat/Support
