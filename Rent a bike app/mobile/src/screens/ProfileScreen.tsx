import React, { useState, useEffect, useMemo, useRef } from 'react';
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
  Platform,
  Animated,
  PanResponder,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useAuthStore } from '../store/authStore';
import { spacing, typography, borderRadius, shadows, type ColorPalette } from '../theme';
import { useTheme } from '../context/ThemeContext';
import { Button, Input, Card } from '../components';
import { formatDate, dateToApiFormat } from '../utils/date';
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

interface PaymentMethod {
  id: string;
  paymentType: string;
  cardLast4?: string | null;
  expiryMonth?: number | null;
  expiryYear?: number | null;
  isDefault: boolean;
  createdAt: string;
}

interface UserNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

const NOTIF_SWIPE_THRESHOLD = 80;
const SCREEN_WIDTH = Dimensions.get('window').width;

function SwipeableNotificationRow({
  children,
  onDelete,
  colors,
  styles,
}: {
  children: React.ReactNode;
  onDelete: () => void;
  colors: ColorPalette;
  styles: any;
}) {
  const translateX = useRef(new Animated.Value(0)).current;

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 5,
      onPanResponderMove: (_, g) => {
        if (g.dx < 0) translateX.setValue(Math.max(g.dx, -NOTIF_SWIPE_THRESHOLD));
      },
      onPanResponderRelease: (_, g) => {
        if (g.dx < -NOTIF_SWIPE_THRESHOLD / 2) {
          Animated.spring(translateX, { toValue: -NOTIF_SWIPE_THRESHOLD, useNativeDriver: true, tension: 65, friction: 11 }).start();
        } else {
          Animated.spring(translateX, { toValue: 0, useNativeDriver: true, tension: 65, friction: 11 }).start();
        }
      },
    })
  ).current;

  const handleDelete = () => {
    Animated.timing(translateX, { toValue: -SCREEN_WIDTH, duration: 200, useNativeDriver: true }).start(() => onDelete());
  };

  return (
    <View style={styles.swipeableNotifContainer}>
      <TouchableOpacity
        style={[styles.swipeableNotifDelete, { backgroundColor: colors.error }]}
        onPress={handleDelete}
        activeOpacity={1}
      >
        <Text style={styles.swipeableNotifDeleteText}>Delete</Text>
      </TouchableOpacity>
      <Animated.View style={[styles.swipeableNotifFront, { transform: [{ translateX }] }]} {...panResponder.panHandlers}>
        {children}
      </Animated.View>
    </View>
  );
}

export default function ProfileScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { user, logout, checkAuth } = useAuthStore();
  const [credits, setCredits] = useState<UserCredits | null>(null);
  const [loadingCredits, setLoadingCredits] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const { colors, isDark, setDark } = useTheme();
  const styles = useMemo(() => StyleSheet.create(createProfileStyles(colors)), [colors]);

  
  const [editProfileModal, setEditProfileModal] = useState(false);
  const [settingsModal, setSettingsModal] = useState(false);
  const [changePasswordModal, setChangePasswordModal] = useState(false);
  const [addCreditsModal, setAddCreditsModal] = useState(false);
  const [helpModal, setHelpModal] = useState(false);
  const [expandedFAQ, setExpandedFAQ] = useState<number | null>(null);
  const [paymentMethodsModal, setPaymentMethodsModal] = useState(false);
  const [showAddCardModal, setShowAddCardModal] = useState(false);
  const [notificationsModal, setNotificationsModal] = useState(false);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [loadingPaymentMethods, setLoadingPaymentMethods] = useState(false);
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');
  const [savingCard, setSavingCard] = useState(false);

  // Form states
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [phone, setPhone] = useState('');
  const [dateOfBirthDate, setDateOfBirthDate] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [creditAmount, setCreditAmount] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadCredits();
  }, []);

  useEffect(() => {
    if (paymentMethodsModal) {
      loadPaymentMethods();
    }
  }, [paymentMethodsModal]);

  useEffect(() => {
    if (notificationsModal) {
      loadNotifications();
    }
  }, [notificationsModal]);

  useEffect(() => {
    loadNotifications();
  }, []);

  // Open notifications modal when navigated from push notification tap
  useEffect(() => {
    const openNotifications = (route.params as { openNotifications?: boolean })?.openNotifications;
    if (openNotifications) {
      setNotificationsModal(true);
      navigation.setParams({ openNotifications: false } as never);
    }
  }, [route.params, navigation]);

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
        dateOfBirth: dateOfBirthDate ? dateToApiFormat(dateOfBirthDate) : undefined,
      });
      await checkAuth();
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

  const loadPaymentMethods = async () => {
    setLoadingPaymentMethods(true);
    try {
      const response = await api.get('/payments/methods');
      setPaymentMethods(response.data.data || []);
    } catch (error) {
      console.error('Failed to load payment methods:', error);
      Alert.alert('Error', 'Failed to load payment methods');
    } finally {
      setLoadingPaymentMethods(false);
    }
  };

  const loadNotifications = async () => {
    setLoadingNotifications(true);
    try {
      const response = await api.get('/notifications');
      setNotifications(response.data.data || []);
    } catch (error) {
      console.error('Failed to load notifications:', error);
      Alert.alert('Error', 'Failed to load notifications');
    } finally {
      setLoadingNotifications(false);
    }
  };

  const handleNotificationPress = async (n: UserNotification) => {
    if (n.isRead) return;
    try {
      await api.patch(`/notifications/${n.id}/read`);
      setNotifications((prev) =>
        prev.map((item) => (item.id === n.id ? { ...item, isRead: true } : item))
      );
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  const handleDeleteNotification = async (n: UserNotification) => {
    try {
      await api.delete(`/notifications/${n.id}`);
      setNotifications((prev) => prev.filter((item) => item.id !== n.id));
    } catch (error) {
      console.error('Failed to delete notification:', error);
    }
  };

  const formatExpiry = (month: number | null, year: number | null) => {
    if (month == null || year == null) return '—';
    const y = year > 2000 ? String(year).slice(-2) : String(year);
    return `${String(month).padStart(2, '0')}/${y}`;
  };

  const handleAddCard = async () => {
    const num = cardNumber.replace(/\D/g, '');
    if (num.length < 13) {
      Alert.alert('Error', 'Please enter a valid card number');
      return;
    }
    const expiryMatch = expiry.trim().match(/^(\d{1,2})\s*\/\s*(\d{2,4})$/);
    if (!expiryMatch) {
      Alert.alert('Error', 'Enter expiry as MM/YY');
      return;
    }
    let month = parseInt(expiryMatch[1], 10);
    let year = parseInt(expiryMatch[2], 10);
    if (year < 100) year += 2000;
    if (month < 1 || month > 12) {
      Alert.alert('Error', 'Invalid month');
      return;
    }
    if (cvc.length < 3) {
      Alert.alert('Error', 'Enter a valid CVC');
      return;
    }
    setSavingCard(true);
    try {
      await api.post('/payments/add-method', {
        paymentType: 'CARD',
        cardNumber: num,
        expiryMonth: month,
        expiryYear: year,
        cvc: cvc.trim(),
      });
      await loadPaymentMethods();
      setShowAddCardModal(false);
      setCardNumber('');
      setExpiry('');
      setCvc('');
      Alert.alert('Success', 'Card added');
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to add card');
    } finally {
      setSavingCard(false);
    }
  };

  const handleDeleteCard = (id: string) => {
    Alert.alert(
      'Remove card',
      'Remove this card?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/payments/methods/${id}`);
              await loadPaymentMethods();
            } catch (e: any) {
              Alert.alert('Error', e.response?.data?.message || 'Failed to remove card');
            }
          },
        },
      ]
    );
  };

  if (!user) {
    return null;
  }

  const unreadNotificationCount = notifications.filter((n) => !n.isRead).length;

  type MenuItem = {
    icon: React.ReactNode;
    label: string;
    onPress: () => void;
    badge?: string;
    toggle?: boolean;
    value?: boolean;
    onToggle?: (value: boolean) => void;
  };

  const menuItems: MenuItem[] = [
    {
      icon: <EditIcon size={22} color={colors.text} />,
      label: 'Edit Profile',
      onPress: () => {
        setFirstName(user.firstName);
        setLastName(user.lastName);
        setDateOfBirthDate(user.dateOfBirth ? new Date(user.dateOfBirth) : null);
        setEditProfileModal(true);
      },
    },
    {
      icon: <CreditCardIcon size={22} color={colors.text} />,
      label: 'Payment Methods',
      onPress: () => setPaymentMethodsModal(true),
    },
    {
      icon: <BellIcon size={22} color={colors.text} />,
      label: 'Notifications',
      onPress: () => setNotificationsModal(true),
      badge: unreadNotificationCount > 0 ? String(unreadNotificationCount) : undefined,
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
    <SafeAreaView style={styles.container} edges={[]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {}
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

        {}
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

        {}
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
                  {item.badge != null && item.badge !== '' && (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{item.badge}</Text>
                    </View>
                  )}
                </View>
                {item.toggle ? (
                  <Switch
                    value={item.value ?? false}
                    onValueChange={item.onToggle ?? (() => {})}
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
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Date of birth (optional)</Text>
              <TouchableOpacity
                style={styles.dateTouchable}
                onPress={() => setShowDatePicker(true)}
              >
                <Text style={[styles.dateTouchableText, !dateOfBirthDate && styles.datePlaceholder]}>
                  {dateOfBirthDate ? formatDate(dateOfBirthDate) : 'DD/MM/YYYY'}
                </Text>
              </TouchableOpacity>
            </View>
            {showDatePicker && (
              <DateTimePicker
                value={dateOfBirthDate || new Date(2000, 0, 1)}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                maximumDate={new Date()}
                themeVariant={isDark ? 'dark' : 'light'}
                textColor={isDark ? undefined : '#000000'}
                onChange={(_: unknown, selectedDate?: Date) => {
                  setShowDatePicker(Platform.OS === 'ios');
                  if (selectedDate) setDateOfBirthDate(selectedDate);
                }}
              />
            )}
            <Button
              title="Save Changes"
              onPress={handleUpdateProfile}
              loading={saving}
              style={styles.modalButton}
            />
          </View>
        </SafeAreaView>
      </Modal>

      {}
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
                  value={isDark}
                  onValueChange={setDark}
                  trackColor={{ false: colors.border, true: colors.primaryLight }}
                  thumbColor={isDark ? colors.primary : colors.surface}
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

      {}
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

      {}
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
            <View style={styles.helpActions}>
              <Button
                title="Contact Support"
                onPress={() => {
                  setHelpModal(false);
                  navigation.navigate('SupportChat' as never);
                }}
                variant="primary"
                style={styles.helpButton}
              />
              <Button
                title="Report a Problem"
                onPress={() => {
                  setHelpModal(false);
                  navigation.navigate('ReportProblem' as never);
                }}
                variant="outline"
                style={styles.helpButton}
              />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {}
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

      {}
      <Modal
        visible={paymentMethodsModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setPaymentMethodsModal(false)}
      >
        <SafeAreaView style={styles.modalContainer} edges={['bottom']}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Payment Methods</Text>
            <TouchableOpacity onPress={() => setPaymentMethodsModal(false)}>
              <XIcon size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          {loadingPaymentMethods ? (
            <View style={styles.pmCentered}>
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : (
            <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
              <Text style={styles.pmHint}>
                Cards are stored for development. They will not be charged until production.
              </Text>
              {paymentMethods.length === 0 ? (
                <Card variant="outlined" style={styles.pmEmptyCard}>
                  <CreditCardIcon size={40} color={colors.textLight} />
                  <Text style={styles.pmEmptyText}>No cards yet</Text>
                  <Text style={styles.pmEmptySubtext}>Add a card to pay for rides</Text>
                </Card>
              ) : (
                paymentMethods.map((m) => (
                  <Card key={m.id} variant="elevated" style={styles.pmCardRow}>
                    <View style={styles.pmCardLeft}>
                      <CreditCardIcon size={24} color={colors.primary} />
                      <View>
                        <Text style={styles.pmCardLabel}>
                          •••• •••• •••• {m.cardLast4 || '****'}
                        </Text>
                        <Text style={styles.pmCardExpiry}>
                          {formatExpiry(m.expiryMonth ?? null, m.expiryYear ?? null)}
                          {m.isDefault ? ' · Default' : ''}
                        </Text>
                      </View>
                    </View>
                    <TouchableOpacity
                      onPress={() => handleDeleteCard(m.id)}
                      style={styles.pmDeleteBtn}
                    >
                      <Text style={styles.pmDeleteText}>Remove</Text>
                    </TouchableOpacity>
                  </Card>
                ))
              )}
              <Button
                title="Add card"
                onPress={() => setShowAddCardModal(true)}
                icon={<PlusIcon size={20} color={colors.onPrimary} />}
                style={styles.pmAddButton}
              />
            </ScrollView>
          )}
        </SafeAreaView>
      </Modal>

      {/* Notifications Modal */}
      <Modal
        visible={notificationsModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setNotificationsModal(false)}
      >
        <SafeAreaView style={styles.modalContainer} edges={['bottom']}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Notifications</Text>
            <TouchableOpacity onPress={() => setNotificationsModal(false)}>
              <XIcon size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          {loadingNotifications ? (
            <View style={styles.pmCentered}>
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : (
            <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
              {notifications.length === 0 ? (
                <Card variant="outlined" style={styles.pmEmptyCard}>
                  <BellIcon size={40} color={colors.textLight} />
                  <Text style={styles.pmEmptyText}>No notifications yet</Text>
                </Card>
              ) : (
                <Card variant="outlined" padding="none">
                  {notifications.map((n, index) => (
                    <SwipeableNotificationRow
                      key={n.id}
                      onDelete={() => handleDeleteNotification(n)}
                      colors={colors}
                      styles={styles}
                    >
                      <TouchableOpacity
                        style={[
                          styles.notificationItem,
                          index !== notifications.length - 1 && styles.notificationItemBorder,
                          !n.isRead && styles.notificationItemUnread,
                        ]}
                        onPress={() => handleNotificationPress(n)}
                        activeOpacity={0.7}
                      >
                        <View style={styles.notificationItemMain}>
                          <Text style={styles.notificationTitle} numberOfLines={1}>
                            {n.title}
                          </Text>
                          <Text style={styles.notificationTime}>
                            {new Date(n.createdAt).toLocaleDateString(undefined, {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </Text>
                          <Text style={styles.notificationMessage} numberOfLines={2}>
                            {n.type === 'ADMIN_REPLY'
                              ? 'You have a new message from support.'
                              : n.message}
                          </Text>
                        </View>
                        {!n.isRead && <View style={styles.notificationUnreadDot} />}
                      </TouchableOpacity>
                    </SwipeableNotificationRow>
                  ))}
                </Card>
              )}
            </ScrollView>
          )}
        </SafeAreaView>
      </Modal>

      {}
      <Modal
        visible={showAddCardModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowAddCardModal(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Add card</Text>
            <TouchableOpacity onPress={() => setShowAddCardModal(false)}>
              <XIcon size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          <View style={styles.modalContent}>
            <Input
              label="Card number"
              value={cardNumber}
              onChangeText={setCardNumber}
              placeholder="1234 5678 9012 3456"
              keyboardType="number-pad"
              maxLength={19}
            />
            <Input
              label="Expiry (MM/YY)"
              value={expiry}
              onChangeText={setExpiry}
              placeholder="MM/YY"
              keyboardType="number-pad"
              maxLength={7}
            />
            <Input
              label="CVC"
              value={cvc}
              onChangeText={setCvc}
              placeholder="123"
              keyboardType="number-pad"
              secureTextEntry
              maxLength={4}
            />
            <Button
              title="Save card"
              onPress={handleAddCard}
              loading={savingCard}
              style={styles.modalButton}
            />
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

function createProfileStyles(c: ColorPalette) {
  return {
    container: {
      flex: 1,
      backgroundColor: c.background,
    },
    scrollContent: {
      padding: spacing.lg,
    },
    profileHeader: {
      alignItems: 'center' as const,
      marginBottom: spacing.xl,
    },
    avatarContainer: {
      marginBottom: spacing.md,
    },
    avatar: {
      width: 80,
      height: 80,
      borderRadius: 40,
      backgroundColor: c.primaryLight,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
    },
    avatarText: {
      fontSize: typography.sizes.xxl,
      fontWeight: '600' as const,
      color: c.primary,
    },
    userName: {
      fontSize: typography.sizes.xl,
      fontWeight: '600' as const,
      color: c.textDark,
      marginBottom: spacing.xs,
    },
    userEmail: {
      fontSize: typography.sizes.md,
      color: c.textLight,
    },
    creditsCard: {
      marginBottom: spacing.xl,
      backgroundColor: c.surface,
    },
    creditsHeader: {
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      alignItems: 'center' as const,
      marginBottom: spacing.sm,
    },
    creditsInfo: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: spacing.sm,
    },
    creditsLabel: {
      fontSize: typography.sizes.sm,
      color: c.textLight,
      fontWeight: '500' as const,
    },
    addButton: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: c.primary,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
    },
    creditsAmount: {
      fontSize: typography.sizes.xxxl,
      fontWeight: 'bold' as const,
      color: c.textDark,
      marginBottom: spacing.xs,
    },
    creditsHint: {
      fontSize: typography.sizes.sm,
      color: c.textLight,
    },
    menuSection: {
      marginBottom: spacing.xl,
    },
    sectionTitle: {
      fontSize: typography.sizes.sm,
      fontWeight: '600' as const,
      color: c.textLight,
      marginBottom: spacing.sm,
      textTransform: 'uppercase' as const,
      letterSpacing: 0.5,
    },
    menuItem: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      justifyContent: 'space-between' as const,
      padding: spacing.md,
    },
    menuItemBorder: {
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    menuItemLeft: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: spacing.md,
    },
    menuItemLabel: {
      fontSize: typography.sizes.md,
      color: c.textDark,
    },
    badge: {
      backgroundColor: c.primaryLight,
      paddingHorizontal: spacing.sm,
      paddingVertical: 2,
      borderRadius: borderRadius.sm,
    },
    badgeText: {
      fontSize: typography.sizes.xs,
      color: c.primary,
      fontWeight: '500' as const,
    },
    logoutButton: {
      marginTop: spacing.lg,
      marginBottom: spacing.lg,
    },
    settingsCard: {
      marginBottom: spacing.md,
    },
    settingsItem: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      justifyContent: 'space-between' as const,
      padding: spacing.md,
    },
    settingsItemLeft: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: spacing.md,
    },
    settingsItemLabel: {
      fontSize: typography.sizes.md,
      color: c.textDark,
    },
    settingsDivider: {
      height: 1,
      backgroundColor: c.border,
      marginLeft: spacing.md,
    },
    faqCard: {
      marginBottom: spacing.md,
    },
    faqItem: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      justifyContent: 'space-between' as const,
      padding: spacing.md,
    },
    faqQuestion: {
      flex: 1,
      fontSize: typography.sizes.md,
      color: c.textDark,
      fontWeight: '500' as const,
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
      color: c.textLight,
      lineHeight: typography.sizes.md * 1.5,
    },
    helpActions: {
      marginTop: spacing.lg,
      gap: spacing.md,
    },
    helpButton: {
      marginBottom: spacing.sm,
    },
    modalContainer: {
      flex: 1,
      backgroundColor: c.background,
    },
    modalHeader: {
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      alignItems: 'center' as const,
      padding: spacing.lg,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    modalTitle: {
      fontSize: typography.sizes.xl,
      fontWeight: '600' as const,
      color: c.textDark,
    },
    modalContent: {
      padding: spacing.lg,
    },
    modalButton: {
      marginTop: spacing.md,
    },
    inputGroup: { marginBottom: spacing.md },
    inputLabel: {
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
    quickAmounts: {
      flexDirection: 'row' as const,
      gap: spacing.sm,
      marginBottom: spacing.lg,
    },
    quickAmountButton: {
      flex: 1,
      paddingVertical: spacing.sm,
      borderRadius: borderRadius.sm,
      borderWidth: 1,
      borderColor: c.primary,
      alignItems: 'center' as const,
    },
    quickAmountText: {
      color: c.primary,
      fontWeight: '600' as const,
      fontSize: typography.sizes.md,
    },
    
    pmHint: {
      fontSize: typography.sizes.sm,
      color: c.textLight,
      marginBottom: spacing.lg,
    },
    pmEmptyCard: {
      alignItems: 'center' as const,
      padding: spacing.xl,
      marginBottom: spacing.lg,
    },
    pmEmptyText: {
      fontSize: typography.sizes.md,
      fontWeight: '600' as const,
      color: c.textDark,
      marginTop: spacing.md,
    },
    pmEmptySubtext: {
      fontSize: typography.sizes.sm,
      color: c.textLight,
      marginTop: spacing.xs,
    },
    pmCardRow: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      justifyContent: 'space-between' as const,
      marginBottom: spacing.md,
    },
    pmCardLeft: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: spacing.md,
    },
    pmCardLabel: {
      fontSize: typography.sizes.md,
      fontWeight: '600' as const,
      color: c.textDark,
    },
    pmCardExpiry: {
      fontSize: typography.sizes.sm,
      color: c.textLight,
      marginTop: 2,
    },
    pmDeleteBtn: {
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
    },
    pmDeleteText: {
      fontSize: typography.sizes.sm,
      color: c.error,
      fontWeight: '500' as const,
    },
    pmAddButton: { marginTop: spacing.md },
    pmCentered: {
      flex: 1,
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
    },
    
    swipeableNotifContainer: {
      overflow: 'hidden' as const,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    swipeableNotifDelete: {
      position: 'absolute' as const,
      right: 0,
      top: 0,
      bottom: 0,
      width: NOTIF_SWIPE_THRESHOLD,
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
    },
    swipeableNotifDeleteText: {
      color: c.surface,
      fontSize: typography.sizes.sm,
      fontWeight: '600' as const,
    },
    swipeableNotifFront: {
      backgroundColor: c.surface,
    },
    notificationItem: {
      flexDirection: 'row' as const,
      alignItems: 'flex-start' as const,
      justifyContent: 'space-between' as const,
      padding: spacing.md,
    },
    notificationItemBorder: {
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    notificationItemUnread: {
      backgroundColor: c.surfaceAlt,
    },
    notificationItemMain: {
      flex: 1,
    },
    notificationTitle: {
      fontSize: typography.sizes.md,
      fontWeight: '600' as const,
      color: c.textDark,
      marginBottom: spacing.xs,
    },
    notificationTime: {
      fontSize: typography.sizes.xs,
      color: c.textLight,
      marginBottom: spacing.xs,
    },
    notificationMessage: {
      fontSize: typography.sizes.sm,
      color: c.textLight,
      lineHeight: typography.sizes.sm * 1.4,
    },
    notificationUnreadDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: c.primary,
      marginLeft: spacing.sm,
      marginTop: 6,
    },
  };
}
