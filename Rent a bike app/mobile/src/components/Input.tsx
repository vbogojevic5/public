import React, { useState, useMemo } from 'react';
import {
  View,
  TextInput,
  Text,
  StyleSheet,
  TextInputProps,
  TouchableOpacity,
  ViewStyle,
} from 'react-native';
import { spacing, borderRadius, typography } from '../theme';
import { useTheme } from '../context/ThemeContext';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  onRightIconPress?: () => void;
  containerStyle?: ViewStyle;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  leftIcon,
  rightIcon,
  onRightIconPress,
  containerStyle,
  style,
  ...props
}) => {
  const { colors } = useTheme();
  const styles = useMemo(() => StyleSheet.create(createInputStyles(colors)), [colors]);
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={[styles.container, containerStyle]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <View
        style={[
          styles.inputContainer,
          isFocused && styles.inputFocused,
          error && styles.inputError,
        ]}
      >
        {leftIcon && <View style={styles.iconLeft}>{leftIcon}</View>}
        <TextInput
          style={[
            styles.input,
            leftIcon && styles.inputWithLeftIcon,
            rightIcon && styles.inputWithRightIcon,
            style,
          ]}
          placeholderTextColor={colors.textLight}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          {...props}
        />
        {rightIcon && (
          <TouchableOpacity
            style={styles.iconRight}
            onPress={onRightIconPress}
            disabled={!onRightIconPress}
          >
            {rightIcon}
          </TouchableOpacity>
        )}
      </View>
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
};

function createInputStyles(colors: import('../theme').ColorPalette) {
  return {
    container: { marginBottom: spacing.md },
    label: {
      fontSize: typography.sizes.sm,
      color: colors.text,
      marginBottom: spacing.xs,
      fontWeight: '500' as const,
    },
    inputContainer: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: borderRadius.sm,
    },
    inputFocused: {
      borderColor: colors.primary,
      borderWidth: 1.5,
    },
    inputError: {
      borderColor: colors.error,
    },
    input: {
      flex: 1,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.md,
      fontSize: typography.sizes.md,
      color: colors.textDark,
    },
    inputWithLeftIcon: { paddingLeft: spacing.xs },
    inputWithRightIcon: { paddingRight: spacing.xs },
    iconLeft: { paddingLeft: spacing.md },
    iconRight: { paddingRight: spacing.md },
    error: {
      fontSize: typography.sizes.xs,
      color: colors.error,
      marginTop: spacing.xs,
    },
  };
}

export default Input;
