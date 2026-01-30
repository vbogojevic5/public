import React, { useMemo } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { spacing, borderRadius, typography, shadows } from '../theme';
import { useTheme } from '../context/ThemeContext';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: ViewStyle;
  textStyle?: TextStyle;
  fullWidth?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  style,
  textStyle,
  fullWidth = true,
}) => {
  const { colors } = useTheme();
  const styles = useMemo(() => StyleSheet.create(createButtonStyles(colors)), [colors]);
  const isDisabled = disabled || loading;

  const buttonStyles = [
    styles.base,
    styles[variant],
    styles[`size_${size}`],
    fullWidth && styles.fullWidth,
    isDisabled && styles.disabled,
    style,
  ];

  const textStyles = [
    styles.text,
    styles[`text_${variant}`],
    styles[`textSize_${size}`],
    isDisabled && styles.textDisabled,
    textStyle,
  ];

  return (
    <TouchableOpacity
      style={buttonStyles}
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === 'outline' || variant === 'ghost' ? colors.primary : colors.onPrimary}
          size="small"
        />
      ) : (
        <>
          {icon && <>{icon}</>}
          <Text style={textStyles}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
};

function createButtonStyles(colors: import('../theme').ColorPalette) {
  return {
    base: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      borderRadius: borderRadius.sm,
      gap: spacing.sm,
    },
    fullWidth: {
      width: '100%' as const,
    },
    primary: {
      backgroundColor: colors.primary,
      ...shadows.sm,
    },
    secondary: {
      backgroundColor: colors.primaryLight,
    },
    outline: {
      backgroundColor: 'transparent',
      borderWidth: 1.5,
      borderColor: colors.primary,
    },
    ghost: {
      backgroundColor: 'transparent',
    },
    danger: {
      backgroundColor: colors.error,
      ...shadows.sm,
    },
    size_sm: {
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
    },
    size_md: {
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.lg,
    },
    size_lg: {
      paddingVertical: spacing.lg,
      paddingHorizontal: spacing.xl,
    },
    disabled: {
      opacity: 0.5,
    },
    text: {
      fontWeight: '600' as const,
    },
    text_primary: {
      color: colors.onPrimary,
    },
    text_secondary: {
      color: colors.text,
    },
    text_outline: {
      color: colors.primary,
    },
    text_ghost: {
      color: colors.primary,
    },
    text_danger: {
      color: colors.onPrimary,
    },
    textSize_sm: {
      fontSize: typography.sizes.sm,
    },
    textSize_md: {
      fontSize: typography.sizes.md,
    },
    textSize_lg: {
      fontSize: typography.sizes.lg,
    },
    textDisabled: {
      opacity: 0.7,
    },
  };
}

export default Button;
