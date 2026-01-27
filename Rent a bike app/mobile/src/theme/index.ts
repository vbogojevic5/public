// Rent a Bike - Theme Constants
// Inspired by Lime's clean, minimalistic design

export const colors = {
  // Primary palette
  primary: '#94AEE3',      // Medium blue - main actions
  primaryLight: '#B5C7EB', // Light blue - backgrounds, cards
  primaryDark: '#7A9AD8',  // Darker blue - pressed states
  
  // Neutrals
  text: '#60697C',         // Dark gray/blue - primary text
  textLight: '#8B95A8',    // Lighter text
  textDark: '#3D4555',     // Darker text for headings
  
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
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const typography = {
  // Font family (will use system font, Open Sans-like)
  fontFamily: {
    regular: 'System',
    medium: 'System',
    semiBold: 'System',
    bold: 'System',
  },
  
  // Font sizes
  sizes: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
  
  // Line heights
  lineHeights: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
  },
};

export const shadows = {
  sm: {
    shadowColor: '#60697C',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: '#60697C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#60697C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
};

// Common styles
export const commonStyles = {
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    ...shadows.md,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
    padding: spacing.md,
    fontSize: typography.sizes.md,
    color: colors.text,
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.sm,
    padding: spacing.md,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  buttonText: {
    color: colors.surface,
    fontSize: typography.sizes.md,
    fontWeight: '600' as const,
  },
};

export default {
  colors,
  spacing,
  borderRadius,
  typography,
  shadows,
  commonStyles,
};
