import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import * as Location from 'expo-location';
import { useRentalStore } from '../store/rentalStore';
import { useCreditsStore } from '../store/creditsStore';
import { useTheme } from '../context/ThemeContext';
import { spacing, typography, borderRadius, shadows, type ColorPalette } from '../theme';
import { Button, Card } from '../components';
import {
  BikeIcon,
  XIcon,
  PauseIcon,
  PlayIcon,
  StopIcon,
  MapPinIcon,
} from '../components/Icons';
import { formatPrice } from '../utils/price';
import { MIN_CREDITS_TO_START_RENTAL } from '../utils/constants';

export default function ActiveRentalScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const styles = useMemo(() => StyleSheet.create(createActiveRentalStyles(colors)), [colors]);
  const { activeRental, checkActiveRental, endRental } = useRentalStore();
  const { fetchBalance } = useCreditsStore();
  const [displayElapsedSeconds, setDisplayElapsedSeconds] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const elapsedSyncRef = useRef<{ serverElapsed: number; clientTime: number } | null>(null);

  useEffect(() => {
    if (!activeRental) {
      (navigation as any).navigate('Main');
      return;
    }

    setIsPaused(!!activeRental.pausedAt);

    // Fetch fresh data so we get server-authoritative elapsedSeconds (avoids clock skew)
    checkActiveRental();
  }, [activeRental?.id]);

  useEffect(() => {
    if (!activeRental) return;

    const serverElapsed = activeRental.elapsedSeconds;
    if (typeof serverElapsed === 'number') {
      elapsedSyncRef.current = { serverElapsed, clientTime: Date.now() };
      setDisplayElapsedSeconds(Math.max(0, serverElapsed));
    }
  }, [activeRental?.elapsedSeconds]);

  useEffect(() => {
    if (!activeRental) return;

    const interval = setInterval(() => {
      const sync = elapsedSyncRef.current;
      if (sync && !activeRental.pausedAt) {
        const elapsed = sync.serverElapsed + Math.floor((Date.now() - sync.clientTime) / 1000);
        setDisplayElapsedSeconds(Math.max(0, elapsed));
      }
    }, 1000);

    const refreshInterval = setInterval(() => {
      checkActiveRental();
    }, 30000);

    return () => {
      clearInterval(interval);
      clearInterval(refreshInterval);
    };
  }, [activeRental?.id, activeRental?.pausedAt]);

  // Poll credits during active rental; if balance <= 0, end rental and notify user
  useEffect(() => {
    if (!activeRental) return;

    let intervalId: ReturnType<typeof setInterval> | null = null;
    intervalId = setInterval(async () => {
      const balance = await fetchBalance();
      if (balance <= 0 && intervalId) {
        clearInterval(intervalId);
        intervalId = null;
        try {
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (status !== 'granted') return;
          const location = await Location.getCurrentPositionAsync({});
          await endRental(
            activeRental.id,
            location.coords.latitude,
            location.coords.longitude
          );
          Alert.alert(
            'Out of Credits',
            "You've run out of credits. Your rental has been ended. Add more credits to continue riding.",
            [{ text: 'OK', onPress: () => (navigation as any).navigate('Main') }]
          );
        } catch (err: any) {
          Alert.alert(
            'Out of Credits',
            "You've run out of credits. Please return the bike and end your rental, or add more credits to continue.",
            [{ text: 'OK' }]
          );
        }
      }
    }, 60000); // every 60 seconds

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [activeRental?.id]);

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return {
      hours: hours.toString().padStart(2, '0'),
      minutes: minutes.toString().padStart(2, '0'),
      seconds: secs.toString().padStart(2, '0'),
    };
  };

  const calculatePrice = () => {
    if (!activeRental) return '0.00';
    const hours = displayElapsedSeconds / 3600;
    const pricePerHour = parseFloat(activeRental.bike.pricePerHour);
    const startingPrice = parseFloat(activeRental.bike.startingPrice || '0');
    return (startingPrice + hours * pricePerHour).toFixed(2);
  };

  const getBikeTypeColor = (type: string) => {
    switch (type) {
      case 'CITY':
        return colors.bikeCity;
      case 'ELECTRIC':
        return colors.bikeElectric;
      case 'MOUNTAIN':
        return colors.bikeMountain;
      default:
        return colors.primary;
    }
  };

  const handlePauseResume = () => {
    if (isPaused) {
      // Resume
      Alert.alert(
        'Resume Ride',
        'Are you ready to continue your ride?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Resume',
            onPress: () => {
              // TODO: Call API to resume
              setIsPaused(false);
              Alert.alert('Resumed', 'Your ride has been resumed');
            },
          },
        ]
      );
    } else {
      // Pause
      Alert.alert(
        'Pause Ride',
        'You can only pause your ride in designated parking zones. Are you in a parking zone?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Pause',
            onPress: () => {
              // TODO: Call API to pause (needs location validation)
              setIsPaused(true);
              Alert.alert('Paused', 'Your ride has been paused. The timer is stopped.');
            },
          },
        ]
      );
    }
  };

  const handleEndRental = () => {
    setShowEndConfirm(true);
  };

  const confirmEndRental = async () => {
    if (!activeRental) return;
    setLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Location permission is required to end the rental');
        setLoading(false);
        return;
      }
      const location = await Location.getCurrentPositionAsync({});
      await endRental(
        activeRental.id,
        location.coords.latitude,
        location.coords.longitude
      );
      setShowEndConfirm(false);
      Alert.alert(
        'Ride Ended',
        `Your ride has ended. Final charge: ${formatPrice(calculatePrice())} (paid from your credits).`,
        [{ text: 'OK', onPress: () => (navigation as any).navigate('Main') }]
      );
    } catch (err: any) {
      Alert.alert(
        'Error',
        err.response?.data?.message || 'Failed to end rental. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    (navigation as any).navigate('Main');
  };

  if (!activeRental) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const time = formatTime(displayElapsedSeconds);
  const bikeColor = getBikeTypeColor(activeRental.bike.type);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
          <XIcon size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Active Ride</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Content */}
      <View style={styles.content}>
        {/* Bike Info Card */}
        <Card style={styles.bikeCard} variant="elevated">
          <View style={styles.bikeInfo}>
            <View style={[styles.bikeIconContainer, { backgroundColor: bikeColor + '20' }]}>
              <BikeIcon size={28} color={bikeColor} />
            </View>
            <View style={styles.bikeDetails}>
              <Text style={styles.bikeCode}>{activeRental.bike.bikeCode}</Text>
              <Text style={styles.bikeType}>
                {activeRental.bike.type.toLowerCase()} bike
              </Text>
            </View>
            {isPaused && (
              <View style={styles.pausedBadge}>
                <Text style={styles.pausedText}>PAUSED</Text>
              </View>
            )}
          </View>
        </Card>

        {/* Timer Display */}
        <View style={styles.timerContainer}>
          <View style={styles.timerDisplay}>
            <View style={styles.timeUnit}>
              <Text style={styles.timeValue}>{time.hours}</Text>
              <Text style={styles.timeLabel}>hours</Text>
            </View>
            <Text style={styles.timeSeparator}>:</Text>
            <View style={styles.timeUnit}>
              <Text style={styles.timeValue}>{time.minutes}</Text>
              <Text style={styles.timeLabel}>min</Text>
            </View>
            <Text style={styles.timeSeparator}>:</Text>
            <View style={styles.timeUnit}>
              <Text style={styles.timeValue}>{time.seconds}</Text>
              <Text style={styles.timeLabel}>sec</Text>
            </View>
          </View>
          {isPaused && (
            <Text style={styles.pausedMessage}>Timer paused</Text>
          )}
        </View>

        {/* Price Display */}
        <Card style={styles.priceCard}>
          <Text style={styles.priceLabel}>Current Fare</Text>
          <View style={styles.priceRow}>
            <Text style={styles.priceCurrency}>$</Text>
            <Text style={styles.priceValue}>{calculatePrice()}</Text>
          </View>
          <Text style={styles.priceRate}>
            ${parseFloat(activeRental.bike.pricePerHour).toFixed(2)} per hour
          </Text>
        </Card>

        {/* Info Card */}
        <Card style={styles.infoCard} variant="outlined">
          <View style={styles.infoRow}>
            <MapPinIcon size={18} color={colors.textLight} />
            <Text style={styles.infoText}>
              End your ride when you're done. The final amount will be charged from your credits.
            </Text>
          </View>
        </Card>
      </View>

      {/* End rental confirmation modal */}
      <Modal
        visible={showEndConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => !loading && setShowEndConfirm(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>End Ride?</Text>
            <Text style={styles.modalPrice}>{formatPrice(calculatePrice())}</Text>
            <Text style={styles.modalSubtext}>
              This amount will be charged from your app credits.
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelButton}
                onPress={() => setShowEndConfirm(false)}
                disabled={loading}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmButton}
                onPress={confirmEndRental}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={colors.surface} />
                ) : (
                  <Text style={styles.modalConfirmText}>End Ride</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Action Buttons */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={[
            styles.actionButton,
            isPaused ? styles.resumeButton : styles.pauseButton,
          ]}
          onPress={handlePauseResume}
        >
          {isPaused ? (
            <PlayIcon size={24} color={colors.primary} />
          ) : (
            <PauseIcon size={24} color={colors.warning} />
          )}
          <Text style={[
            styles.actionButtonText,
            isPaused ? styles.resumeButtonText : styles.pauseButtonText,
          ]}>
            {isPaused ? 'Resume' : 'Pause'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.endButton} onPress={handleEndRental}>
          <StopIcon size={24} color={colors.surface} />
          <Text style={styles.endButtonText}>End Ride</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

function createActiveRentalStyles(c: ColorPalette) {
  return {
    container: {
      flex: 1,
      backgroundColor: c.background,
    },
    header: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      justifyContent: 'space-between' as const,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
      backgroundColor: c.surface,
    },
    closeButton: {
      width: 40,
      height: 40,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
    },
    headerTitle: {
      fontSize: typography.sizes.lg,
      fontWeight: '600' as const,
      color: c.textDark,
    },
    placeholder: { width: 40 },
    content: {
      flex: 1,
      padding: spacing.lg,
    },
    bikeCard: { marginBottom: spacing.lg },
    bikeInfo: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
    },
    bikeIconContainer: {
      width: 56,
      height: 56,
      borderRadius: 28,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      marginRight: spacing.md,
    },
    bikeDetails: { flex: 1 },
    bikeCode: {
      fontSize: typography.sizes.xl,
      fontWeight: '600' as const,
      color: c.textDark,
    },
    bikeType: {
      fontSize: typography.sizes.sm,
      color: c.textLight,
      textTransform: 'capitalize' as const,
    },
    pausedBadge: {
      backgroundColor: c.warning + '20',
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
      borderRadius: borderRadius.sm,
    },
    pausedText: {
      color: c.warning,
      fontSize: typography.sizes.xs,
      fontWeight: '700' as const,
    },
    timerContainer: {
      alignItems: 'center' as const,
      marginVertical: spacing.xl,
    },
    timerDisplay: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
    },
    timeUnit: { alignItems: 'center' as const },
    timeValue: {
      fontSize: 56,
      fontWeight: '700' as const,
      color: c.textDark,
      fontVariant: ['tabular-nums'] as const,
    },
    timeLabel: {
      fontSize: typography.sizes.sm,
      color: c.textLight,
      marginTop: -spacing.xs,
    },
    timeSeparator: {
      fontSize: 48,
      fontWeight: '300' as const,
      color: c.textLight,
      marginHorizontal: spacing.sm,
      marginBottom: spacing.lg,
    },
    pausedMessage: {
      marginTop: spacing.sm,
      fontSize: typography.sizes.md,
      color: c.warning,
      fontWeight: '500' as const,
    },
    priceCard: {
      alignItems: 'center' as const,
      marginBottom: spacing.lg,
    },
    priceLabel: {
      fontSize: typography.sizes.sm,
      color: c.textLight,
      marginBottom: spacing.xs,
    },
    priceRow: {
      flexDirection: 'row' as const,
      alignItems: 'flex-start' as const,
    },
    priceCurrency: {
      fontSize: typography.sizes.xl,
      fontWeight: '600' as const,
      color: c.success,
      marginTop: spacing.xs,
    },
    priceValue: {
      fontSize: 48,
      fontWeight: '700' as const,
      color: c.success,
    },
    priceRate: {
      fontSize: typography.sizes.sm,
      color: c.textLight,
      marginTop: spacing.xs,
    },
    infoCard: {
      backgroundColor: c.primaryLight + '30',
      borderColor: c.primaryLight,
    },
    infoRow: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: spacing.sm,
    },
    infoText: {
      flex: 1,
      fontSize: typography.sizes.sm,
      color: c.text,
      lineHeight: typography.sizes.sm * typography.lineHeights.relaxed,
    },
    actions: {
      flexDirection: 'row' as const,
      padding: spacing.lg,
      gap: spacing.md,
      borderTopWidth: 1,
      borderTopColor: c.border,
      backgroundColor: c.surface,
    },
    actionButton: {
      flex: 1,
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      paddingVertical: spacing.md,
      borderRadius: borderRadius.sm,
      gap: spacing.sm,
    },
    pauseButton: {
      backgroundColor: c.warning + '15',
      borderWidth: 1.5,
      borderColor: c.warning,
    },
    resumeButton: {
      backgroundColor: c.primary + '15',
      borderWidth: 1.5,
      borderColor: c.primary,
    },
    actionButtonText: {
      fontSize: typography.sizes.md,
      fontWeight: '600' as const,
    },
    pauseButtonText: { color: c.warning },
    resumeButtonText: { color: c.primary },
    endButton: {
      flex: 1,
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      paddingVertical: spacing.md,
      borderRadius: borderRadius.sm,
      backgroundColor: c.error,
      gap: spacing.sm,
      ...shadows.sm,
    },
    endButtonText: {
      color: c.surface,
      fontSize: typography.sizes.md,
      fontWeight: '600' as const,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.5)',
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
      padding: spacing.lg,
    },
    modalContent: {
      backgroundColor: c.surface,
      borderRadius: borderRadius.lg,
      padding: spacing.xl,
      width: '100%' as const,
      maxWidth: 320,
    },
    modalTitle: {
      fontSize: typography.sizes.xl,
      fontWeight: '600' as const,
      color: c.textDark,
      textAlign: 'center' as const,
      marginBottom: spacing.sm,
    },
    modalPrice: {
      fontSize: 40,
      fontWeight: '700' as const,
      color: c.success,
      textAlign: 'center' as const,
      marginBottom: spacing.xs,
    },
    modalSubtext: {
      fontSize: typography.sizes.sm,
      color: c.textLight,
      textAlign: 'center' as const,
      marginBottom: spacing.xl,
    },
    modalButtons: {
      flexDirection: 'row' as const,
      gap: spacing.md,
    },
    modalCancelButton: {
      flex: 1,
      paddingVertical: spacing.md,
      borderRadius: borderRadius.sm,
      backgroundColor: c.background,
      alignItems: 'center' as const,
    },
    modalCancelText: {
      fontSize: typography.sizes.md,
      fontWeight: '600' as const,
      color: c.text,
    },
    modalConfirmButton: {
      flex: 1,
      paddingVertical: spacing.md,
      borderRadius: borderRadius.sm,
      backgroundColor: c.error,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
    },
    modalConfirmText: {
      fontSize: typography.sizes.md,
      fontWeight: '600' as const,
      color: c.surface,
    },
  };
}
