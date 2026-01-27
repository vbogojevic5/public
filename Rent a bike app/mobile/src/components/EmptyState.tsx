import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, spacing, typography } from '../theme';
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  iconContainer: {
    marginBottom: spacing.lg,
    opacity: 0.8,
  },
  title: {
    fontSize: typography.sizes.xl,
    fontWeight: '600',
    color: colors.textDark,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  message: {
    fontSize: typography.sizes.md,
    color: colors.textLight,
    textAlign: 'center',
    lineHeight: typography.sizes.md * typography.lineHeights.relaxed,
    maxWidth: 280,
  },
  button: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.xl,
  },
});

export default EmptyState;
