const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

module.exports = ({ config }) => ({
  ...config,
  extra: {
    ...(config?.extra || {}),
    googleMapsApiKey: (process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || '').trim(),
  },
});
