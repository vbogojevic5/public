// Load single global .env from repo root (no copy; use outer env)
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Fix for Windows EPERM errors - reduce worker processes
config.maxWorkers = 1;
config.watchFolders = [__dirname];

// Mock react-native-maps on web to prevent bundling errors
// Only set up custom resolver if we have a default one to chain to
if (config.resolver && typeof config.resolver.resolveRequest === 'function') {
  const defaultResolver = config.resolver.resolveRequest;
  config.resolver.resolveRequest = (context, moduleName, platform) => {
    if (platform === 'web' && moduleName === 'react-native-maps') {
      // Return mock file for web
      return {
        filePath: path.resolve(__dirname, 'src/mocks/react-native-maps.ts'),
        type: 'sourceFile',
      };
    }
    // Use default resolver for everything else
    return defaultResolver(context, moduleName, platform);
  };
} else {
  // If no default resolver exists, set up a basic one
  config.resolver = config.resolver || {};
  config.resolver.resolveRequest = (context, moduleName, platform) => {
    if (platform === 'web' && moduleName === 'react-native-maps') {
      // Return mock file for web
      return {
        filePath: path.resolve(__dirname, 'src/mocks/react-native-maps.ts'),
        type: 'sourceFile',
      };
    }
    // Use Metro's default resolver via context
    return context.resolveRequest(context, moduleName, platform);
  };
}

module.exports = config;
