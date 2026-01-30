import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { spacing, typography } from '../theme';
import { useTheme } from '../context/ThemeContext';
import { EmptyHistoryIcon, EmptyBikeIcon } from './Icons';
import Button from './Button';

interface EmptyStateProps {
  type: 'history' | 'bikes' | 'custom';
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  customIcon?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  type,
  title,
  message,
  actionLabel,
  onAction,
  customIcon,
}) => {
  const { colors } = useTheme();
  const styles = useMemo(() => StyleSheet.create(createEmptyStateStyles(colors)), [colors]);
  const renderIcon = () => {
    if (customIcon) return customIcon;
    switch (type) {
      case 'history':
        return <EmptyHistoryIcon size={120} color={colors.primaryLight} />;
      case 'bikes':
        return <EmptyBikeIcon size={120} color={colors.primaryLight} />;
      default:
        return <EmptyHistoryIcon size={120} color={colors.primaryLight} />;
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>{renderIcon()}</View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {actionLabel && onAction && (
        <Button
          title={actionLabel}
          onPress={onAction}
          variant="outline"
          size="sm"
          fullWidth={false}
          style={styles.button}
        />
      )}
    </View>
  );
};

function createEmptyStateStyles(colors: import('../theme').ColorPalette) {
  return {
    container: {
      flex: 1,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      padding: spacing.xl,
    },
    iconContainer: {
      marginBottom: spacing.lg,
      opacity: 0.8,
    },
    title: {
      fontSize: typography.sizes.xl,
      fontWeight: '600' as const,
      color: colors.textDark,
      marginBottom: spacing.sm,
      textAlign: 'center' as const,
    },
    message: {
      fontSize: typography.sizes.md,
      color: colors.textLight,
      textAlign: 'center' as const,
      lineHeight: typography.sizes.md * typography.lineHeights.relaxed,
      maxWidth: 280,
    },
    button: {
      marginTop: spacing.lg,
      paddingHorizontal: spacing.xl,
    },
  };
}

export default EmptyState;
