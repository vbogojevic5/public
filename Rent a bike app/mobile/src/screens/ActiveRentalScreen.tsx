import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Pressable,
  Alert,
  ActivityIndicator,
  Modal,
  Image,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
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
import api from '../services/api';

export default function ActiveRentalScreen() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const styles = useMemo(() => StyleSheet.create(createActiveRentalStyles(colors)), [colors]);
  const { activeRental, checkActiveRental, endRental, pauseRental, resumeRental } = useRentalStore();
  const { fetchBalance } = useCreditsStore();
  const [displayElapsedSeconds, setDisplayElapsedSeconds] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [pauseRemainingSeconds, setPauseRemainingSeconds] = useState(0);
  const [pauseLoading, setPauseLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [returnPhotoUri, setReturnPhotoUri] = useState<string | null>(null);
  const [returnPhotoUrl, setReturnPhotoUrl] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const elapsedSyncRef = useRef<{ serverElapsed: number; clientTime: number } | null>(null);

  useEffect(() => {
    if (!activeRental) {
      (navigation as any).navigate('Main');
      return;
    }

    setIsPaused(!!activeRental.pausedAt);

    
    checkActiveRental();
  }, [activeRental?.id]);

  
  useEffect(() => {
    if (!activeRental) return;
    const serverElapsed = activeRental.elapsedSeconds;
    if (typeof serverElapsed !== 'number') return;
    const now = Date.now();
    const sync = elapsedSyncRef.current;
    const currentComputed = sync
      ? sync.serverElapsed + Math.floor((now - sync.clientTime) / 1000)
      : null;
    const drift = currentComputed != null ? Math.abs(serverElapsed - currentComputed) : 999;
    if (!sync || drift > 3) {
      elapsedSyncRef.current = { serverElapsed, clientTime: now };
      setDisplayElapsedSeconds(Math.max(0, serverElapsed));
    }
  }, [activeRental?.elapsedSeconds]);

  
  useEffect(() => {
    if (!activeRental) return;
    const interval = setInterval(() => {
      if (activeRental.pausedAt) return;
      const sync = elapsedSyncRef.current;
      if (sync) {
        const elapsed = sync.serverElapsed + Math.floor((Date.now() - sync.clientTime) / 1000);
        setDisplayElapsedSeconds((prev) => (elapsed >= 0 ? elapsed : prev));
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [activeRental?.id, activeRental?.pausedAt]);

  useEffect(() => {
    if (!activeRental) return;
    const refreshInterval = setInterval(() => checkActiveRental(), 30000);
    return () => clearInterval(refreshInterval);
  }, [activeRental?.id]);

  
  useEffect(() => {
    if (!activeRental) return;

    let intervalId: ReturnType<typeof setInterval> | null = null;
    intervalId = setInterval(async () => {
      const balance = await fetchBalance();
      if (balance <= 0 && intervalId) {
        clearInterval(intervalId);
        intervalId = null;
        Alert.alert(
          'Out of Credits',
          "You've run out of credits. Please return the bike, take a photo, and end your rental—or add more credits to continue.",
          [{ text: 'OK' }]
        );
      }
    }, 60000); 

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

  const PAUSE_MAX_ELAPSED_SECONDS = 30 * 60;
  const PAUSE_DURATION_SECONDS = 3 * 60;

  const rentalIdRef = useRef(activeRental?.id);
  rentalIdRef.current = activeRental?.id;

  
  useEffect(() => {
    if (!isPaused || pauseRemainingSeconds <= 0) return;
    const t = setInterval(() => {
      setPauseRemainingSeconds((prev) => {
        if (prev <= 1) {
          const id = rentalIdRef.current;
          if (id) {
            resumeRental(id)
              .then(() => checkActiveRental())
              .catch((e: any) =>
                Alert.alert('Error', e.response?.data?.message || 'Failed to resume ride')
              );
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [isPaused, activeRental?.id]);

  const handlePauseResume = async () => {
    if (!activeRental) return;
    if (pauseLoading) return;

    if (isPaused) {
      setPauseLoading(true);
      try {
        await resumeRental(activeRental.id);
        await checkActiveRental();
        setPauseRemainingSeconds(0);
      } catch (e: any) {
        Alert.alert('Error', e.response?.data?.message || 'Failed to resume ride');
      } finally {
        setPauseLoading(false);
      }
    } else {
      if (displayElapsedSeconds >= PAUSE_MAX_ELAPSED_SECONDS) {
        Alert.alert(
          'Pause Not Available',
          'You can only pause your ride within the first 30 minutes.'
        );
        return;
      }
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Location is required to pause (must be in a parking zone).');
        return;
      }
      setPauseLoading(true);
      try {
        const loc = await Location.getCurrentPositionAsync({});
        await pauseRental(
          activeRental.id,
          loc.coords.latitude,
          loc.coords.longitude
        );
        await checkActiveRental();
        setPauseRemainingSeconds(PAUSE_DURATION_SECONDS);
      } catch (e: any) {
        Alert.alert('Error', e.response?.data?.message || 'Failed to pause ride');
      } finally {
        setPauseLoading(false);
      }
    }
  };

  const handleEndRental = () => {
    setReturnPhotoUrl(null);
    setReturnPhotoUri(null);
    setShowEndConfirm(true);
  };

  const closeEndModal = () => {
    if (!loading && !uploadingPhoto) {
      setShowEndConfirm(false);
      setReturnPhotoUrl(null);
      setReturnPhotoUri(null);
    }
  };

  const uploadReturnPhoto = async (uri: string): Promise<string | null> => {
    setUploadingPhoto(true);
    try {
      const formData = new FormData();
      const filename = uri.split('/').pop() || 'photo.jpg';
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : 'image/jpeg';
      formData.append('image', {
        uri: Platform.OS === 'android' ? uri : uri.replace('file://', ''),
        name: filename,
        type: type,
      } as any);
      const response = await api.post('/upload', formData, {
        headers: { 'Content-Type': undefined },
        transformRequest: (data: any) => data,
      });
      return response.data.data?.url ?? null;
    } catch (e: any) {
      Alert.alert('Upload failed', e.response?.data?.message || 'Failed to upload photo. Please try again.');
      return null;
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleTakePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Camera permission is required to take a photo of the parked bike.');
      return;
    }
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });
      if (!result.canceled && result.assets?.[0]?.uri) {
        const uri = result.assets[0].uri;
        setReturnPhotoUri(uri);
        const url = await uploadReturnPhoto(uri);
        if (url) setReturnPhotoUrl(url);
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to take photo. Please try again.');
    }
  };

  const confirmEndRental = async () => {
    if (!activeRental || !returnPhotoUrl) return;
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
        location.coords.longitude,
        returnPhotoUrl
      );
      setShowEndConfirm(false);
      setReturnPhotoUrl(null);
      setReturnPhotoUri(null);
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
      {}
      <View style={styles.header}>
        <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
          <XIcon size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Active Ride</Text>
        <View style={styles.placeholder} />
      </View>

      {}
      <View style={styles.content}>
        {}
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

        {}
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
            <View style={styles.pausedSection}>
              <Text style={styles.pausedMessage}>Timer paused</Text>
              {pauseRemainingSeconds > 0 && (
                <Text style={styles.pauseCountdown}>
                  Resuming in {Math.floor(pauseRemainingSeconds / 60)}:
                  {String(pauseRemainingSeconds % 60).padStart(2, '0')}
                </Text>
              )}
            </View>
          )}
        </View>

        {}
        <Card style={styles.priceCard}>
          <Text style={styles.priceLabel}>Current Fare</Text>
          <View style={styles.priceRow}>
            <Text style={styles.priceCurrency}>$</Text>
            <Text style={styles.priceValue}>{calculatePrice()}</Text>
          </View>
        </Card>

        {}
        <Card style={styles.infoCard} variant="outlined">
          <View style={styles.infoRow}>
            <Text style={styles.infoText}>
              Before ending your ride, please park the bike in a designated parking zone and take a photo of the bike where you parked it.
            </Text>
          </View>
        </Card>
      </View>

      {}
      <Modal
        visible={showEndConfirm}
        transparent
        animationType="fade"
        onRequestClose={closeEndModal}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closeEndModal} />
          <View style={styles.modalContent} pointerEvents="box-none">
            <View style={styles.modalTitleRow}>
              <Text style={styles.modalTitle}>
                {!returnPhotoUrl ? 'End Ride' : 'End Ride?'}
              </Text>
              <TouchableOpacity
                onPress={closeEndModal}
                disabled={loading || uploadingPhoto}
                style={styles.modalCloseButton}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <XIcon size={22} color={colors.textLight} />
              </TouchableOpacity>
            </View>
            {!returnPhotoUrl ? (
              <>
                <Text style={styles.modalSubtext}>
                  Take a photo of the bike where you parked it. You must upload a photo before ending the rental.
                </Text>
                {returnPhotoUri && uploadingPhoto && (
                  <View style={styles.photoPreviewContainer}>
                    <ActivityIndicator size="large" color={colors.primary} />
                    <Text style={styles.uploadingText}>Uploading photo...</Text>
                  </View>
                )}
                {returnPhotoUri && !uploadingPhoto && !returnPhotoUrl && (
                  <View style={styles.photoPreviewContainer}>
                    <Image source={{ uri: returnPhotoUri }} style={styles.photoPreview} />
                    <Text style={styles.uploadingText}>Upload failed or in progress. Tap Take Photo to retry.</Text>
                  </View>
                )}
                <View style={styles.modalButtons}>
                  <TouchableOpacity
                    style={styles.modalCancelButton}
                    onPress={closeEndModal}
                    disabled={loading || uploadingPhoto}
                  >
                    <Text style={styles.modalCancelText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.modalTakePhotoButton}
                    onPress={handleTakePhoto}
                    disabled={uploadingPhoto}
                  >
                    {uploadingPhoto ? (
                      <ActivityIndicator size="small" color={colors.surface} />
                    ) : (
                      <Text style={styles.modalTakePhotoText}>Take Photo</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <>
                {returnPhotoUri && (
                  <View style={styles.photoPreviewContainer}>
                    <Image source={{ uri: returnPhotoUri }} style={styles.photoPreview} />
                  </View>
                )}
                <Text style={styles.modalPrice}>{formatPrice(calculatePrice())}</Text>
                <Text style={styles.modalSubtext}>
                  This amount will be charged from your app credits.
                </Text>
                <View style={styles.modalButtons}>
                  <TouchableOpacity
                    style={styles.modalCancelButton}
                    onPress={closeEndModal}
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
              </>
            )}
          </View>
        </View>
      </Modal>

      {}
      <View style={styles.actions}>
        <TouchableOpacity
          style={[
            styles.actionButton,
            isPaused ? styles.resumeButton : styles.pauseButton,
            (pauseLoading || (!isPaused && displayElapsedSeconds >= PAUSE_MAX_ELAPSED_SECONDS)) && styles.actionButtonDisabled,
          ]}
          onPress={handlePauseResume}
          disabled={pauseLoading || (!isPaused && displayElapsedSeconds >= PAUSE_MAX_ELAPSED_SECONDS)}
        >
          {pauseLoading ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : isPaused ? (
            <PlayIcon size={24} color={colors.primary} />
          ) : (
            <PauseIcon size={24} color={colors.warning} />
          )}
          <Text style={[
            styles.actionButtonText,
            isPaused ? styles.resumeButtonText : styles.pauseButtonText,
          ]}>
            {pauseLoading ? '...' : isPaused ? 'Resume' : displayElapsedSeconds >= PAUSE_MAX_ELAPSED_SECONDS ? 'Pause (30+ min)' : 'Pause'}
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
    pausedSection: {
      marginTop: spacing.sm,
      alignItems: 'center' as const,
    },
    pausedMessage: {
      fontSize: typography.sizes.md,
      color: c.warning,
      fontWeight: '500' as const,
    },
    pauseCountdown: {
      marginTop: spacing.xs,
      fontSize: typography.sizes.sm,
      color: c.textLight,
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
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
    },
    priceCurrency: {
      fontSize: 40,
      fontWeight: '600' as const,
      color: c.success,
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
      textAlign: 'center' as const,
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
    actionButtonDisabled: { opacity: 0.6 },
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
    modalTitleRow: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      justifyContent: 'space-between' as const,
      marginBottom: spacing.sm,
    },
    modalTitle: {
      flex: 1,
      fontSize: typography.sizes.xl,
      fontWeight: '600' as const,
      color: c.textDark,
      textAlign: 'center' as const,
    },
    modalCloseButton: {
      padding: spacing.xs,
      position: 'absolute' as const,
      right: 0,
      top: -spacing.xs,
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
    photoPreviewContainer: {
      alignItems: 'center' as const,
      marginVertical: spacing.md,
    },
    photoPreview: {
      width: 200,
      height: 150,
      borderRadius: borderRadius.sm,
      backgroundColor: c.background,
    },
    uploadingText: {
      marginTop: spacing.sm,
      fontSize: typography.sizes.sm,
      color: c.textLight,
    },
    modalTakePhotoButton: {
      flex: 1,
      paddingVertical: spacing.md,
      borderRadius: borderRadius.sm,
      backgroundColor: c.primary,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
    },
    modalTakePhotoText: {
      fontSize: typography.sizes.md,
      fontWeight: '600' as const,
      color: c.surface,
    },
  };
}
