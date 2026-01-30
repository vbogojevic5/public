import React, { useMemo } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ViewStyle,
} from 'react-native';
import { spacing, borderRadius, shadows } from '../theme';
import { useTheme } from '../context/ThemeContext';

interface CardProps {
  children: React.ReactNode;
  onPress?: () => void;
  style?: ViewStyle;
  variant?: 'default' | 'outlined' | 'elevated';
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Card: React.FC<CardProps> = ({
  children,
  onPress,
  style,
  variant = 'default',
  padding = 'md',
}) => {
  const { colors } = useTheme();
  const styles = useMemo(() => StyleSheet.create(createCardStyles(colors)), [colors]);
  const cardStyles = [
    styles.base,
    styles[variant],
    styles[`padding_${padding}`],
    style,
  ];

  if (onPress) {
    return (
      <TouchableOpacity style={cardStyles} onPress={onPress} activeOpacity={0.7}>
        {children}
      </TouchableOpacity>
    );
  }

  return <View style={cardStyles}>{children}</View>;
};

function createCardStyles(colors: import('../theme').ColorPalette) {
  return {
    base: {
      backgroundColor: colors.surface,
      borderRadius: borderRadius.md,
    },
    default: { ...shadows.sm },
    outlined: {
      borderWidth: 1,
      borderColor: colors.border,
    },
    elevated: { ...shadows.md },
    padding_none: { padding: 0 },
    padding_sm: { padding: spacing.sm },
    padding_md: { padding: spacing.md },
    padding_lg: { padding: spacing.lg },
  };
}

export default Card;
