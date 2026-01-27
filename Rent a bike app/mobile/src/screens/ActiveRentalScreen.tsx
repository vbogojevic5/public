import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useRentalStore } from '../store/rentalStore';
import { colors, spacing, typography, borderRadius, shadows } from '../theme';
import { Button, Card } from '../components';
import {
  BikeIcon,
  XIcon,
  PauseIcon,
  PlayIcon,
  StopIcon,
  MapPinIcon,
} from '../components/Icons';

export default function ActiveRentalScreen() {
  const navigation = useNavigation();
  const { activeRental, checkActiveRental } = useRentalStore();
  const [elapsedTime, setElapsedTime] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!activeRental) {
      navigation.goBack();
      return;
    }

    setIsPaused(!!activeRental.pausedAt);

    // Update elapsed time every second
    const interval = setInterval(() => {
      if (!activeRental.pausedAt) {
        const start = new Date(activeRental.startTime).getTime();
        const pausedSeconds = activeRental.totalPausedSeconds || 0;
        const now = Date.now();
        setElapsedTime(Math.floor((now - start) / 1000) - pausedSeconds);
      }
    }, 1000);

    // Refresh rental data every 30 seconds
    const refreshInterval = setInterval(() => {
      checkActiveRental();
    }, 30000);

    return () => {
      clearInterval(interval);
      clearInterval(refreshInterval);
    };
  }, [activeRental]);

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
    const hours = elapsedTime / 3600;
    const pricePerHour = parseFloat(activeRental.bike.pricePerHour);
    return (hours * pricePerHour).toFixed(2);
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
    Alert.alert(
      'End Ride',
      'Make sure you are in a designated parking zone before ending your ride.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'End Ride',
          style: 'destructive',
          onPress: () => {
            // TODO: Navigate to end rental flow with photo
            Alert.alert('Coming Soon', 'End rental flow with photo upload will be available soon');
          },
        },
      ]
    );
  };

  const handleClose = () => {
    navigation.goBack();
  };

  if (!activeRental) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const time = formatTime(elapsedTime);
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
              Return the bike to a designated parking zone to end your ride
            </Text>
          </View>
        </Card>
      </View>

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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  closeButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: '600',
    color: colors.textDark,
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    padding: spacing.lg,
  },
  bikeCard: {
    marginBottom: spacing.lg,
  },
  bikeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bikeIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  bikeDetails: {
    flex: 1,
  },
  bikeCode: {
    fontSize: typography.sizes.xl,
    fontWeight: '600',
    color: colors.textDark,
  },
  bikeType: {
    fontSize: typography.sizes.sm,
    color: colors.textLight,
    textTransform: 'capitalize',
  },
  pausedBadge: {
    backgroundColor: colors.warning + '20',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  pausedText: {
    color: colors.warning,
    fontSize: typography.sizes.xs,
    fontWeight: '700',
  },
  timerContainer: {
    alignItems: 'center',
    marginVertical: spacing.xl,
  },
  timerDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeUnit: {
    alignItems: 'center',
  },
  timeValue: {
    fontSize: 56,
    fontWeight: '700',
    color: colors.textDark,
    fontVariant: ['tabular-nums'],
  },
  timeLabel: {
    fontSize: typography.sizes.sm,
    color: colors.textLight,
    marginTop: -spacing.xs,
  },
  timeSeparator: {
    fontSize: 48,
    fontWeight: '300',
    color: colors.textLight,
    marginHorizontal: spacing.sm,
    marginBottom: spacing.lg,
  },
  pausedMessage: {
    marginTop: spacing.sm,
    fontSize: typography.sizes.md,
    color: colors.warning,
    fontWeight: '500',
  },
  priceCard: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  priceLabel: {
    fontSize: typography.sizes.sm,
    color: colors.textLight,
    marginBottom: spacing.xs,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  priceCurrency: {
    fontSize: typography.sizes.xl,
    fontWeight: '600',
    color: colors.success,
    marginTop: spacing.xs,
  },
  priceValue: {
    fontSize: 48,
    fontWeight: '700',
    color: colors.success,
  },
  priceRate: {
    fontSize: typography.sizes.sm,
    color: colors.textLight,
    marginTop: spacing.xs,
  },
  infoCard: {
    backgroundColor: colors.primaryLight + '30',
    borderColor: colors.primaryLight,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  infoText: {
    flex: 1,
    fontSize: typography.sizes.sm,
    color: colors.text,
    lineHeight: typography.sizes.sm * typography.lineHeights.relaxed,
  },
  actions: {
    flexDirection: 'row',
    padding: spacing.lg,
    gap: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: borderRadius.sm,
    gap: spacing.sm,
  },
  pauseButton: {
    backgroundColor: colors.warning + '15',
    borderWidth: 1.5,
    borderColor: colors.warning,
  },
  resumeButton: {
    backgroundColor: colors.primary + '15',
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  actionButtonText: {
    fontSize: typography.sizes.md,
    fontWeight: '600',
  },
  pauseButtonText: {
    color: colors.warning,
  },
  resumeButtonText: {
    color: colors.primary,
  },
  endButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.error,
    gap: spacing.sm,
    ...shadows.sm,
  },
  endButtonText: {
    color: colors.surface,
    fontSize: typography.sizes.md,
    fontWeight: '600',
  },
});
