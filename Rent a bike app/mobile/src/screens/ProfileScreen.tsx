import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  ActivityIndicator,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../store/authStore';
import { colors, spacing, typography, borderRadius, shadows } from '../theme';
import { Button, Input, Card } from '../components';
import {
  UserIcon,
  EditIcon,
  LockIcon,
  WalletIcon,
  CreditCardIcon,
  BellIcon,
  LogoutIcon,
  ChevronRightIcon,
  XIcon,
  PlusIcon,
  SettingsIcon,
  HelpIcon,
  ChevronDownIcon,
} from '../components/Icons';
import api from '../services/api';

interface UserCredits {
  balance: string;
}

export default function ProfileScreen() {
  const { user, logout } = useAuthStore();
  const [credits, setCredits] = useState<UserCredits | null>(null);
  const [loadingCredits, setLoadingCredits] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [darkThemeEnabled, setDarkThemeEnabled] = useState(false);

  // Modal states
  const [editProfileModal, setEditProfileModal] = useState(false);
  const [settingsModal, setSettingsModal] = useState(false);
  const [changePasswordModal, setChangePasswordModal] = useState(false);
  const [addCreditsModal, setAddCreditsModal] = useState(false);
  const [helpModal, setHelpModal] = useState(false);
  const [expandedFAQ, setExpandedFAQ] = useState<number | null>(null);

  // Form states
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [phone, setPhone] = useState('');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [creditAmount, setCreditAmount] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadCredits();
  }, []);

  const loadCredits = async () => {
    try {
      const response = await api.get('/payments/credits/balance');
      setCredits(response.data.data);
    } catch (error) {
      console.error('Failed to load credits:', error);
    } finally {
      setLoadingCredits(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await logout();
          },
        },
      ]
    );
  };

  const handleUpdateProfile = async () => {
    if (!firstName.trim() || !lastName.trim()) {
      Alert.alert('Error', 'Name fields cannot be empty');
      return;
    }

    setSaving(true);
    try {
      await api.put('/auth/me', {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim() || undefined,
      });
      Alert.alert('Success', 'Profile updated successfully');
      setEditProfileModal(false);
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!oldPassword || !newPassword || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    if (newPassword.length < 8) {
      Alert.alert('Error', 'New password must be at least 8 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Error', 'New passwords do not match');
      return;
    }

    setSaving(true);
    try {
      await api.post('/auth/change-password', {
        oldPassword,
        newPassword,
      });
      Alert.alert('Success', 'Password changed successfully');
      setChangePasswordModal(false);
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to change password');
    } finally {
      setSaving(false);
    }
  };

  const handleAddCredits = async () => {
    const amount = parseFloat(creditAmount);
    if (isNaN(amount) || amount <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }

    setSaving(true);
    try {
      await api.post('/payments/credits/deposit', { amount });
      await loadCredits();
      Alert.alert('Success', `$${amount.toFixed(2)} added to your account`);
      setAddCreditsModal(false);
      setCreditAmount('');
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to add credits');
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return null;
  }

  const menuItems = [
    {
      icon: <EditIcon size={22} color={colors.text} />,
      label: 'Edit Profile',
      onPress: () => {
        setFirstName(user.firstName);
        setLastName(user.lastName);
        setEditProfileModal(true);
      },
    },
    {
      icon: <CreditCardIcon size={22} color={colors.text} />,
      label: 'Payment Methods',
      onPress: () => Alert.alert('Coming Soon', 'Payment methods feature will be available soon'),
      badge: 'Coming Soon',
    },
    {
      icon: <HelpIcon size={22} color={colors.text} />,
      label: 'Help',
      onPress: () => setHelpModal(true),
    },
    {
      icon: <SettingsIcon size={22} color={colors.text} />,
      label: 'Settings',
      onPress: () => setSettingsModal(true),
    },
  ];

  const faqItems = [
    {
      question: 'How do I rent a bike?',
      answer: 'To rent a bike, open the map view, select a bike marker, and tap "Scan to Ride". Then scan the QR code on the bike to start your rental.',
    },
    {
      question: 'How is the rental price calculated?',
      answer: 'The rental price includes a starting fee plus a per-minute rate. The total cost is calculated based on the duration of your ride, excluding any paused time.',
    },
    {
      question: 'Where can I return the bike?',
      answer: 'You can return the bike at any designated parking zone shown on the map. Make sure to park the bike properly and take a photo when prompted.',
    },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {user.firstName[0]}{user.lastName[0]}
              </Text>
            </View>
          </View>
          <Text style={styles.userName}>
            {user.firstName} {user.lastName}
          </Text>
          <Text style={styles.userEmail}>{user.email}</Text>
        </View>

        {/* Credits Card */}
        <Card style={styles.creditsCard} variant="elevated">
          <View style={styles.creditsHeader}>
            <View style={styles.creditsInfo}>
              <WalletIcon size={24} color={colors.primary} />
              <Text style={styles.creditsLabel}>Available Credits</Text>
            </View>
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => setAddCreditsModal(true)}
            >
              <PlusIcon size={18} color={colors.surface} />
            </TouchableOpacity>
          </View>
          <Text style={styles.creditsAmount}>
            {loadingCredits ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              `$${parseFloat(credits?.balance || '0').toFixed(2)}`
            )}
          </Text>
          <Text style={styles.creditsHint}>
            Use credits to pay for your rides
          </Text>
        </Card>

        {/* Menu Items */}
        <View style={styles.menuSection}>
          <Card variant="outlined" padding="none">
            {menuItems.map((item, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.menuItem,
                  index !== menuItems.length - 1 && styles.menuItemBorder,
                ]}
                onPress={item.onPress}
                disabled={item.toggle}
              >
                <View style={styles.menuItemLeft}>
                  {item.icon}
                  <Text style={styles.menuItemLabel}>{item.label}</Text>
                  {item.badge && (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{item.badge}</Text>
                    </View>
                  )}
                </View>
                {item.toggle ? (
                  <Switch
                    value={item.value}
                    onValueChange={item.onToggle}
                    trackColor={{ false: colors.border, true: colors.primaryLight }}
                    thumbColor={item.value ? colors.primary : colors.surface}
                  />
                ) : (
                  <ChevronRightIcon size={20} color={colors.textLight} />
                )}
              </TouchableOpacity>
            ))}
          </Card>
        </View>


        {/* App Version */}
        <Text style={styles.version}>Version 1.0.0</Text>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal
        visible={editProfileModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setEditProfileModal(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Edit Profile</Text>
            <TouchableOpacity onPress={() => setEditProfileModal(false)}>
              <XIcon size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          <View style={styles.modalContent}>
            <Input
              label="First Name"
              value={firstName}
              onChangeText={setFirstName}
              autoCapitalize="words"
            />
            <Input
              label="Last Name"
              value={lastName}
              onChangeText={setLastName}
              autoCapitalize="words"
            />
            <Input
              label="Phone (optional)"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
            <Button
              title="Save Changes"
              onPress={handleUpdateProfile}
              loading={saving}
              style={styles.modalButton}
            />
          </View>
        </SafeAreaView>
      </Modal>

      {/* Settings Modal */}
      <Modal
        visible={settingsModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSettingsModal(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Settings</Text>
            <TouchableOpacity onPress={() => setSettingsModal(false)}>
              <XIcon size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
            <Card variant="outlined" padding="none" style={styles.settingsCard}>
              <TouchableOpacity
                style={styles.settingsItem}
                onPress={() => {
                  setChangePasswordModal(true);
                  setSettingsModal(false);
                }}
              >
                <View style={styles.settingsItemLeft}>
                  <LockIcon size={22} color={colors.text} />
                  <Text style={styles.settingsItemLabel}>Change Password</Text>
                </View>
                <ChevronRightIcon size={20} color={colors.textLight} />
              </TouchableOpacity>
              <View style={styles.settingsDivider} />
              <View style={styles.settingsItem}>
                <View style={styles.settingsItemLeft}>
                  <BellIcon size={22} color={colors.text} />
                  <Text style={styles.settingsItemLabel}>Notifications</Text>
                </View>
                <Switch
                  value={notificationsEnabled}
                  onValueChange={setNotificationsEnabled}
                  trackColor={{ false: colors.border, true: colors.primaryLight }}
                  thumbColor={notificationsEnabled ? colors.primary : colors.surface}
                />
              </View>
              <View style={styles.settingsDivider} />
              <View style={styles.settingsItem}>
                <View style={styles.settingsItemLeft}>
                  <SettingsIcon size={22} color={colors.text} />
                  <Text style={styles.settingsItemLabel}>Dark Theme</Text>
                </View>
                <Switch
                  value={darkThemeEnabled}
                  onValueChange={setDarkThemeEnabled}
                  trackColor={{ false: colors.border, true: colors.primaryLight }}
                  thumbColor={darkThemeEnabled ? colors.primary : colors.surface}
                />
              </View>
            </Card>
            <Button
              title="Sign Out"
              onPress={() => {
                setSettingsModal(false);
                handleLogout();
              }}
              variant="outline"
              icon={<LogoutIcon size={20} color={colors.primary} />}
              style={styles.logoutButton}
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Change Password Modal */}
      <Modal
        visible={changePasswordModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setChangePasswordModal(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Change Password</Text>
            <TouchableOpacity onPress={() => setChangePasswordModal(false)}>
              <XIcon size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          <View style={styles.modalContent}>
            <Input
              label="Current Password"
              value={oldPassword}
              onChangeText={setOldPassword}
              secureTextEntry
              autoCapitalize="none"
            />
            <Input
              label="New Password"
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              autoCapitalize="none"
              placeholder="Min. 8 characters"
            />
            <Input
              label="Confirm New Password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              autoCapitalize="none"
            />
            <Button
              title="Update Password"
              onPress={handleChangePassword}
              loading={saving}
              style={styles.modalButton}
            />
          </View>
        </SafeAreaView>
      </Modal>

      {/* Help Modal */}
      <Modal
        visible={helpModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setHelpModal(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Help & FAQ</Text>
            <TouchableOpacity onPress={() => setHelpModal(false)}>
              <XIcon size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
            <Card variant="outlined" padding="none" style={styles.faqCard}>
              {faqItems.map((faq, index) => (
                <View key={index}>
                  <TouchableOpacity
                    style={styles.faqItem}
                    onPress={() => setExpandedFAQ(expandedFAQ === index ? null : index)}
                  >
                    <Text style={styles.faqQuestion}>{faq.question}</Text>
                    <ChevronDownIcon
                      size={20}
                      color={colors.textLight}
                      style={[
                        styles.faqChevron,
                        expandedFAQ === index && styles.faqChevronExpanded,
                      ]}
                    />
                  </TouchableOpacity>
                  {expandedFAQ === index && (
                    <View style={styles.faqAnswerContainer}>
                      <Text style={styles.faqAnswer}>{faq.answer}</Text>
                    </View>
                  )}
                  {index < faqItems.length - 1 && <View style={styles.settingsDivider} />}
                </View>
              ))}
            </Card>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Add Credits Modal */}
      <Modal
        visible={addCreditsModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setAddCreditsModal(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add Credits</Text>
            <TouchableOpacity onPress={() => setAddCreditsModal(false)}>
              <XIcon size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          <View style={styles.modalContent}>
            <Text style={styles.addCreditsInfo}>
              Add funds to your account to pay for rides quickly and easily.
            </Text>
            <Input
              label="Amount ($)"
              value={creditAmount}
              onChangeText={setCreditAmount}
              keyboardType="decimal-pad"
              placeholder="0.00"
            />
            <View style={styles.quickAmounts}>
              {[10, 25, 50, 100].map((amount) => (
                <TouchableOpacity
                  key={amount}
                  style={styles.quickAmountButton}
                  onPress={() => setCreditAmount(amount.toString())}
                >
                  <Text style={styles.quickAmountText}>${amount}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Button
              title="Add Credits"
              onPress={handleAddCredits}
              loading={saving}
              style={styles.modalButton}
            />
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: spacing.lg,
  },
  profileHeader: {
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  avatarContainer: {
    marginBottom: spacing.md,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: typography.sizes.xxl,
    fontWeight: '600',
    color: colors.primary,
  },
  userName: {
    fontSize: typography.sizes.xl,
    fontWeight: '600',
    color: colors.textDark,
    marginBottom: spacing.xs,
  },
  userEmail: {
    fontSize: typography.sizes.md,
    color: colors.textLight,
  },
  creditsCard: {
    marginBottom: spacing.xl,
    backgroundColor: colors.surface,
  },
  creditsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  creditsInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  creditsLabel: {
    fontSize: typography.sizes.sm,
    color: colors.textLight,
    fontWeight: '500',
  },
  addButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  creditsAmount: {
    fontSize: typography.sizes.xxxl,
    fontWeight: 'bold',
    color: colors.textDark,
    marginBottom: spacing.xs,
  },
  creditsHint: {
    fontSize: typography.sizes.sm,
    color: colors.textLight,
  },
  menuSection: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: '600',
    color: colors.textLight,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
  },
  menuItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  menuItemLabel: {
    fontSize: typography.sizes.md,
    color: colors.textDark,
  },
  badge: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  badgeText: {
    fontSize: typography.sizes.xs,
    color: colors.primary,
    fontWeight: '500',
  },
  logoutButton: {
    marginTop: spacing.lg,
    marginBottom: spacing.lg,
  },
  settingsCard: {
    marginBottom: spacing.md,
  },
  settingsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
  },
  settingsItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  settingsItemLabel: {
    fontSize: typography.sizes.md,
    color: colors.textDark,
  },
  settingsDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginLeft: spacing.md,
  },
  faqCard: {
    marginBottom: spacing.md,
  },
  faqItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
  },
  faqQuestion: {
    flex: 1,
    fontSize: typography.sizes.md,
    color: colors.textDark,
    fontWeight: '500',
    marginRight: spacing.sm,
  },
  faqChevron: {
    transform: [{ rotate: '0deg' }],
  },
  faqChevronExpanded: {
    transform: [{ rotate: '180deg' }],
  },
  faqAnswerContainer: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
  faqAnswer: {
    fontSize: typography.sizes.sm,
    color: colors.textLight,
    lineHeight: typography.sizes.md * 1.5,
  },
  version: {
    textAlign: 'center',
    fontSize: typography.sizes.sm,
    color: colors.textLight,
  },
  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    fontSize: typography.sizes.xl,
    fontWeight: '600',
    color: colors.textDark,
  },
  modalContent: {
    padding: spacing.lg,
  },
  modalButton: {
    marginTop: spacing.md,
  },
  addCreditsInfo: {
    fontSize: typography.sizes.md,
    color: colors.textLight,
    marginBottom: spacing.lg,
    lineHeight: typography.sizes.md * typography.lineHeights.relaxed,
  },
  quickAmounts: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  quickAmountButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: 'center',
  },
  quickAmountText: {
    color: colors.primary,
    fontWeight: '600',
    fontSize: typography.sizes.md,
  },
});
