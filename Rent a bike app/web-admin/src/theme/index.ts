// Rent a Bike - Theme Constants (Matching Mobile App)
// Inspired by Lime's clean, minimalistic design

export const colors = {
  // Primary palette
  primary: '#94AEE3',      // Medium blue - main actions
  primaryLight: '#B5C7EB', // Light blue - backgrounds, cards
  primaryDark: '#7A9AD8',  // Darker blue - pressed states
  
  // Neutrals
  text: '#60697C',         // Dark gray/blue - primary text
  textLight: '#8B95A8',    // Lighter text
  textDark: '#3D4555',    // Darker text for headings
  
  // Backgrounds
  background: '#F8FAFC',   // Very light gray-blue
  surface: '#FFFFFF',      // White cards
  surfaceAlt: '#EEF2F7',   // Alternative surface
  
  // Status colors
  success: '#4CAF50',
  warning: '#FF9800',
  error: '#EF5350',
  
  // Borders
  border: '#E2E8F0',
  borderFocus: '#94AEE3',
  
  // Overlays
  overlay: 'rgba(96, 105, 124, 0.5)',
  
  // Bike type colors
  bikeCity: '#94AEE3',
  bikeElectric: '#4CAF50',
  bikeMountain: '#FF9800',
};

export const spacing = {
  xs: '4px',
  sm: '8px',
  md: '16px',
  lg: '24px',
  xl: '32px',
  xxl: '48px',
};

export const borderRadius = {
  sm: '8px',
  md: '12px',
  lg: '16px',
  xl: '24px',
  full: '9999px',
};

export const typography = {
  fontFamily: {
    regular: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", "Oxygen", "Ubuntu", "Cantarell", "Fira Sans", "Droid Sans", "Helvetica Neue", sans-serif',
  },
  
  sizes: {
    xs: '12px',
    sm: '14px',
    md: '16px',
    lg: '18px',
    xl: '20px',
    xxl: '24px',
    xxxl: '32px',
  },
  
  weights: {
    regular: 400,
    medium: 500,
    semiBold: 600,
    bold: 700,
  },
  
  lineHeights: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
  },
};

export const shadows = {
  sm: '0 1px 2px rgba(96, 105, 124, 0.08)',
  md: '0 2px 8px rgba(96, 105, 124, 0.1)',
  lg: '0 4px 16px rgba(96, 105, 124, 0.15)',
};

export default {
  colors,
  spacing,
  borderRadius,
  typography,
  shadows,
};
