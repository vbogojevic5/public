import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useAuthStore } from '../store/authStore';
import { spacing, typography, borderRadius, type ColorPalette } from '../theme';
import { useTheme } from '../context/ThemeContext';
import { Button, Input } from '../components';
import { BikeIcon, ChevronRightIcon } from '../components/Icons';
import { formatDate, dateToApiFormat } from '../utils/date';

interface FormErrors {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  dateOfBirth?: string;
  password?: string;
  confirmPassword?: string;
}

export default function RegisterScreen() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  
  const navigation = useNavigation();
  const { colors, setForceLight } = useTheme();
  const styles = useMemo(() => StyleSheet.create(createRegisterStyles(colors)), [colors]);
  const register = useAuthStore((state) => state.register);

  useEffect(() => {
    setForceLight(true);
    return () => setForceLight(false);
  }, [setForceLight]);

  const validate = () => {
    const newErrors: FormErrors = {};

    if (!firstName.trim()) {
      newErrors.firstName = 'First name is required';
    }

    if (!lastName.trim()) {
      newErrors.lastName = 'Last name is required';
    }

    if (!email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = 'Please enter a valid email';
    }

    if (phone && !/^\+?[\d\s-]{8,}$/.test(phone)) {
      newErrors.phone = 'Please enter a valid phone number';
    }

    if (!password) {
      newErrors.password = 'Password is required';
    } else if (password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const clearError = (field: keyof FormErrors) => {
    if (errors[field]) {
      setErrors({ ...errors, [field]: undefined });
    }
  };

  const handleRegister = async () => {
    if (!validate()) return;

    setLoading(true);
    try {
      await register({
        email,
        password,
        firstName,
        lastName,
        phone: phone || undefined,
        dateOfBirth: dateOfBirth ? dateToApiFormat(dateOfBirth) : undefined,
      });
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        'Registration failed. Please try again.';

      Alert.alert('Registration Failed', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <View style={styles.backIcon}>
                <ChevronRightIcon size={20} color={colors.text} />
              </View>
              <Text style={styles.backText}>Back</Text>
            </TouchableOpacity>
          </View>

          {/* Title Section */}
          <View style={styles.titleSection}>
            <Text style={styles.title}>Create Account</Text>
            <Text style={styles.subtitle}>
              Join us and start riding today
            </Text>
          </View>

          {/* Form Section */}
          <View style={styles.formSection}>
            <View style={styles.row}>
              <View style={styles.halfInput}>
                <Input
                  label="First Name"
                  placeholder="John"
                  value={firstName}
                  onChangeText={(text) => {
                    setFirstName(text);
                    clearError('firstName');
                  }}
                  autoCapitalize="words"
                  error={errors.firstName}
                />
              </View>
              <View style={styles.halfInput}>
                <Input
                  label="Last Name"
                  placeholder="Doe"
                  value={lastName}
                  onChangeText={(text) => {
                    setLastName(text);
                    clearError('lastName');
                  }}
                  autoCapitalize="words"
                  error={errors.lastName}
                />
              </View>
            </View>

            <Input
              label="Email"
              placeholder="john@example.com"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                clearError('email');
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              error={errors.email}
            />

            <Input
              label="Phone (optional)"
              placeholder="+1 234 567 8900"
              value={phone}
              onChangeText={(text) => {
                setPhone(text);
                clearError('phone');
              }}
              keyboardType="phone-pad"
              error={errors.phone}
            />

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Date of birth (optional)</Text>
              <TouchableOpacity
                style={styles.dateTouchable}
                onPress={() => setShowDatePicker(true)}
              >
                <Text style={[styles.dateTouchableText, !dateOfBirth && styles.datePlaceholder]}>
                  {dateOfBirth ? formatDate(dateOfBirth) : 'DD/MM/YYYY'}
                </Text>
              </TouchableOpacity>
            </View>
            {showDatePicker && (
              <DateTimePicker
                value={dateOfBirth || new Date(2000, 0, 1)}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                maximumDate={new Date()}
                themeVariant="light"
                textColor="#000000"
                onChange={(_, selectedDate) => {
                  setShowDatePicker(Platform.OS === 'ios');
                  if (selectedDate) setDateOfBirth(selectedDate);
                }}
              />
            )}

            <Input
              label="Password"
              placeholder="Min. 8 characters"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                clearError('password');
              }}
              secureTextEntry
              autoCapitalize="none"
              error={errors.password}
            />

            <Input
              label="Confirm Password"
              placeholder="Re-enter your password"
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                clearError('confirmPassword');
              }}
              secureTextEntry
              autoCapitalize="none"
              error={errors.confirmPassword}
            />

            <Button
              title="Create Account"
              onPress={handleRegister}
              loading={loading}
              style={styles.registerButton}
            />
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account?</Text>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Text style={styles.signInText}>Sign In</Text>
            </TouchableOpacity>
          </View>

          {/* Terms */}
          <Text style={styles.terms}>
            By creating an account, you agree to our{' '}
            <Text style={styles.termsLink}>Terms of Service</Text> and{' '}
            <Text style={styles.termsLink}>Privacy Policy</Text>
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function createRegisterStyles(c: ColorPalette) {
  return {
    container: { flex: 1, backgroundColor: c.background },
    keyboardView: { flex: 1 },
    scrollContent: { flexGrow: 1, padding: spacing.lg },
    header: { marginBottom: spacing.md },
    backButton: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      alignSelf: 'flex-start' as const,
    },
    backIcon: {
      transform: [{ rotate: '180deg' }],
      marginRight: spacing.xs,
    },
    backText: { color: c.text, fontSize: typography.sizes.md },
    titleSection: { marginBottom: spacing.xl },
    title: {
      fontSize: typography.sizes.xxl,
      fontWeight: 'bold' as const,
      color: c.textDark,
      marginBottom: spacing.xs,
    },
    subtitle: { fontSize: typography.sizes.md, color: c.textLight },
    formSection: { marginBottom: spacing.lg },
    row: { flexDirection: 'row' as const, gap: spacing.md },
    halfInput: { flex: 1 },
    inputGroup: { marginBottom: spacing.md },
    label: {
      fontSize: typography.sizes.sm,
      color: c.text,
      marginBottom: spacing.xs,
      fontWeight: '500' as const,
    },
    dateTouchable: {
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.md,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: borderRadius.sm,
      backgroundColor: c.surface,
    },
    dateTouchableText: {
      fontSize: typography.sizes.md,
      color: c.textDark,
    },
    datePlaceholder: { color: c.textLight },
    registerButton: { marginTop: spacing.md },
    footer: {
      flexDirection: 'row' as const,
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
      gap: spacing.xs,
      marginBottom: spacing.md,
    },
    footerText: { color: c.textLight, fontSize: typography.sizes.md },
    signInText: {
      color: c.primary,
      fontSize: typography.sizes.md,
      fontWeight: '600' as const,
    },
    terms: {
      textAlign: 'center' as const,
      fontSize: typography.sizes.sm,
      color: c.textLight,
      lineHeight: typography.sizes.sm * typography.lineHeights.relaxed,
      paddingHorizontal: spacing.lg,
    },
    termsLink: { color: c.primary, fontWeight: '500' as const },
  };
}
