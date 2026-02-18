import React, { useState, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import api from '../services/api';
import { spacing, typography, borderRadius, type ColorPalette } from '../theme';
import { useTheme } from '../context/ThemeContext';
import { XIcon } from '../components/Icons';
import { useRentalStore } from '../store/rentalStore';
import { useCreditsStore } from '../store/creditsStore';
import { MIN_CREDITS_TO_START_RENTAL } from '../utils/constants';

export default function QRScannerScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { colors } = useTheme();
  const styles = useMemo(() => StyleSheet.create(createQRScannerStyles(colors)), [colors]);
  const { checkActiveRental } = useRentalStore();
  const { fetchBalance } = useCreditsStore();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const processingRef = useRef(false); 

  
  const expectedBikeId = (route.params as any)?.bikeId;

  const handleBarCodeScanned = async ({ data }: { data: string }) => {
    if (processingRef.current) return;
    processingRef.current = true;
    setScanned(true);
    setLoading(true);

    const reset = () => {
      processingRef.current = false;
      setScanned(false);
      setLoading(false);
    };

    try {
      
      const qrData = JSON.parse(data);
      const { bikeId, bikeCode } = qrData;

      if (!bikeId || !bikeCode) {
        throw new Error('Invalid QR code format');
      }

      
      if (expectedBikeId && expectedBikeId !== bikeId) {
        Alert.alert(
          'Wrong Bike',
          'The scanned QR code does not match the selected bike. Please scan the correct QR code.',
          [{ text: 'OK', onPress: reset }]
        );
        return;
      }

      
      const balance = await fetchBalance();
      if (balance < MIN_CREDITS_TO_START_RENTAL) {
        throw new Error(
          `You need at least $${MIN_CREDITS_TO_START_RENTAL} in credits to start a rental. Please add credits first.`
        );
      }

      
      const { status: locationStatus } = await Location.requestForegroundPermissionsAsync();
      if (locationStatus !== 'granted') {
        throw new Error('Location permission is required to start a rental');
      }

      const location = await Location.getCurrentPositionAsync({});
      const { latitude, longitude } = location.coords;

      
      let reservationConverted = false;
      try {
        const resRes = await api.get('/reservations/active');
        const activeRes = resRes.data?.data ?? null;
        if (activeRes?.bikeId === bikeId) {
          await api.post(`/reservations/${activeRes.id}/convert`, { latitude, longitude });
          reservationConverted = true;
        }
      } catch (_) {
        
      }

      if (!reservationConverted) {
        await api.post('/rentals/start', {
          qrData: data,
          latitude,
          longitude,
        });
      }

      
      await checkActiveRental();

      Alert.alert(
        'Rental Started!',
        `You've successfully started your rental. Enjoy your ride!`,
        [
          {
            text: 'OK',
            onPress: () => {
              (navigation as any).navigate('Main');
            },
          },
        ]
      );
    } catch (error: any) {
      console.error('QR scan error:', error);
      processingRef.current = false;
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        'Failed to start rental. Please try again.';

      Alert.alert('Error', errorMessage, [
        {
          text: 'OK',
          onPress: () => {
            setScanned(false);
            setLoading(false);
          },
        },
      ]);
    }
  };

  if (!permission) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.message}>Requesting camera permission...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContent}>
          <Text style={styles.message}>Camera permission is required to scan QR codes</Text>
          <TouchableOpacity
            style={styles.button}
            onPress={requestPermission}
          >
            <Text style={styles.buttonText}>Grant Permission</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Scan QR Code</Text>
        <TouchableOpacity
          style={styles.closeButton}
          onPress={() => (navigation as any).navigate('Main')}
          disabled={loading}
        >
          <XIcon size={24} color={colors.surface} />
        </TouchableOpacity>
      </View>

      <View style={styles.scannerContainer}>
        <CameraView
          style={StyleSheet.absoluteFillObject}
          facing="back"
          onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
          barcodeScannerSettings={{
            barcodeTypes: ['qr'],
          }}
        />

        {}
        <View style={styles.overlay}>
          <View style={styles.overlayTop} />
          <View style={styles.overlayMiddle}>
            <View style={styles.overlaySide} />
            <View style={styles.scanArea}>
              <View style={[styles.corner, styles.topLeft]} />
              <View style={[styles.corner, styles.topRight]} />
              <View style={[styles.corner, styles.bottomLeft]} />
              <View style={[styles.corner, styles.bottomRight]} />
            </View>
            <View style={styles.overlaySide} />
          </View>
          <View style={styles.overlayBottom} />
        </View>

        {loading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Starting rental...</Text>
          </View>
        )}
      </View>

      <View style={styles.footer}>
        <Text style={styles.instructionText}>
          Position the QR code within the frame
        </Text>
        {scanned && !loading && (
          <TouchableOpacity
            style={styles.rescanButton}
            onPress={() => {
              setScanned(false);
            }}
          >
            <Text style={styles.rescanButtonText}>Scan Again</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

function createQRScannerStyles(c: ColorPalette) {
  return {
    container: { flex: 1, backgroundColor: c.background },
    centerContent: {
      flex: 1,
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
      padding: spacing.xl,
    },
    message: {
      marginTop: spacing.md,
      fontSize: typography.sizes.md,
      color: c.textLight,
      textAlign: 'center' as const,
    },
    button: {
      marginTop: spacing.lg,
      backgroundColor: c.primary,
      paddingHorizontal: spacing.xl,
      paddingVertical: spacing.md,
      borderRadius: borderRadius.md,
    },
    buttonText: {
      color: c.surface,
      fontSize: typography.sizes.md,
      fontWeight: '600' as const,
    },
    header: {
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      alignItems: 'center' as const,
      padding: spacing.lg,
      backgroundColor: c.surface,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    headerTitle: {
      fontSize: typography.sizes.xl,
      fontWeight: '600' as const,
      color: c.textDark,
    },
    closeButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: c.primary,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
    },
    scannerContainer: { flex: 1, position: 'relative' as const },
    overlay: {
      ...StyleSheet.absoluteFillObject,
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
    },
    overlayTop: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      width: '100%',
    },
    overlayMiddle: { flexDirection: 'row' as const, width: '100%' },
    overlaySide: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)' },
    scanArea: { width: 250, height: 250, position: 'relative' as const },
    corner: {
      position: 'absolute' as const,
      width: 30,
      height: 30,
      borderColor: c.primary,
    },
    topLeft: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4 },
    topRight: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4 },
    bottomLeft: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4 },
    bottomRight: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4 },
    overlayBottom: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      width: '100%',
    },
    loadingOverlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
    },
    loadingText: {
      marginTop: spacing.md,
      color: c.surface,
      fontSize: typography.sizes.md,
    },
    footer: {
      padding: spacing.xl,
      backgroundColor: c.surface,
      borderTopWidth: 1,
      borderTopColor: c.border,
      alignItems: 'center' as const,
    },
    instructionText: {
      fontSize: typography.sizes.md,
      color: c.textLight,
      textAlign: 'center' as const,
      marginBottom: spacing.md,
    },
    rescanButton: {
      marginTop: spacing.sm,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.sm,
    },
    rescanButtonText: {
      color: c.primary,
      fontSize: typography.sizes.md,
      fontWeight: '600' as const,
    },
  };
}
