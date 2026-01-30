// Rent a Bike - Light and Dark themes

export const lightColors = {
  primary: '#3B82F6',
  primaryLight: '#60A5FA',
  primaryDark: '#2563EB',
  text: '#1E293B',
  textLight: '#64748B',
  textDark: '#0F172A',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F5F9',
  success: '#22C55E',
  warning: '#F59E0B',
  error: '#EF4444',
  border: '#E2E8F0',
  borderFocus: '#3B82F6',
  overlay: 'rgba(0, 0, 0, 0.5)',
  bikeCity: '#3B82F6',
  bikeElectric: '#22C55E',
  bikeMountain: '#F59E0B',
  onPrimary: '#FFFFFF',
};

export const darkColors = {
  primary: '#94AEE3',
  primaryLight: '#6B8BC7',
  primaryDark: '#7A9AD8',
  text: '#E2E8F0',
  textLight: '#94A3B8',
  textDark: '#F1F5F9',
  background: '#0F172A',
  surface: '#1E293B',
  surfaceAlt: '#334155',
  success: '#4CAF50',
  warning: '#FF9800',
  error: '#EF5350',
  border: '#334155',
  borderFocus: '#94AEE3',
  overlay: 'rgba(15, 23, 42, 0.7)',
  bikeCity: '#94AEE3',
  bikeElectric: '#4CAF50',
  bikeMountain: '#FF9800',
  onPrimary: '#FFFFFF',
};

export type ColorPalette = typeof darkColors;

export function getColors(isDark: boolean): ColorPalette {
  return isDark ? darkColors : lightColors;
}

// Default export for components that haven't migrated to useTheme() yet
export const colors = darkColors;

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

export function getCommonStyles(colors: ColorPalette) {
  return {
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
}

export default {
  lightColors,
  darkColors,
  getColors,
  spacing,
  borderRadius,
  typography,
  shadows,
  getCommonStyles,
};
