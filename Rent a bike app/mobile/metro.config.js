// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Fix for Windows EPERM errors - reduce worker processes
config.maxWorkers = 1;
config.watchFolders = [__dirname];

module.exports = config;
