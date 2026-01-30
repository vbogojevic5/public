// Maps utility - Metro resolver handles web vs native
import { Platform } from 'react-native';

// This require will be replaced by Metro resolver on web
// @ts-ignore - react-native-maps is native-only
const maps = require('react-native-maps');

const MapView = maps?.default || maps?.MapView || null;
const Marker = maps?.Marker || null;
const Circle = maps?.Circle || null;

export { MapView, Marker, Circle };
