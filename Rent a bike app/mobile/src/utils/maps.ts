
import { Platform } from 'react-native';



const maps = require('react-native-maps');

const MapView = maps?.default || maps?.MapView || null;
const Marker = maps?.Marker || null;
const Circle = maps?.Circle || null;
const Polyline = maps?.Polyline || null;

export { MapView, Marker, Circle, Polyline };
