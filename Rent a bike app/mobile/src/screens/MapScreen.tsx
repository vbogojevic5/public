import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
  Text,
  Modal,
  ScrollView,
  Dimensions,
  Platform,
  Animated,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { useNavigation } from '@react-navigation/native';
import api from '../services/api';
import { useRentalStore } from '../store/rentalStore';
import { colors, spacing, typography, borderRadius, shadows } from '../theme';
import { Button, Card, EmptyState } from '../components';
import {
  BikeIcon,
  MapPinIcon,
  RefreshIcon,
  XIcon,
  LocationIcon,
  QRCodeIcon,
  FilterIcon,
  CheckIcon,
} from '../components/Icons';
import { formatPrice } from '../utils/price';
import { MapView, Marker } from '../utils/maps';

interface Bike {
  id: string;
  bikeCode: string;
  type: string;
  pricePerHour: string;
  startingPrice?: string;
  status: string;
  currentLatitude: number | null;
  currentLongitude: number | null;
  distance?: number;
}

const BIKE_TYPES = [
  { value: 'CITY', label: 'City', icon: '🏙️' },
  { value: 'ELECTRIC', label: 'Electric', icon: '⚡' },
  { value: 'MOUNTAIN', label: 'Mountain', icon: '⛰️' },
];

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function MapScreen() {
  const [bikes, setBikes] = useState<Bike[]>([]);
  const [filteredBikes, setFilteredBikes] = useState<Bike[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userLocation, setUserLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [selectedBike, setSelectedBike] = useState<Bike | null>(null);
  const [selectedBikeTypes, setSelectedBikeTypes] = useState<string[]>(['CITY', 'ELECTRIC', 'MOUNTAIN']); // All selected by default
  const [showFilterModal, setShowFilterModal] = useState(false);
  const filterModalSlideAnim = useRef(new Animated.Value(-300)).current; // Start off-screen at top
  const bikeModalSlideAnim = useRef(new Animated.Value(600)).current; // Start off-screen at bottom
  const [isOnline, setIsOnline] = useState(true);
  const [liveLocation, setLiveLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [currentRegion, setCurrentRegion] = useState<{
    latitude: number;
    longitude: number;
    latitudeDelta: number;
    longitudeDelta: number;
  } | null>(null);
  
  const navigation = useNavigation();
  const { activeRental, checkActiveRental } = useRentalStore();
  const mapRef = useRef<any>(null);
  const insets = useSafeAreaInsets();
  const locationSubscriptionRef = useRef<Location.LocationSubscription | null>(null);
  const regionChangeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    requestLocationPermission();
    checkActiveRental();
    checkNetworkStatus();
    
    // Check network status periodically
    const networkCheckInterval = setInterval(() => {
      checkNetworkStatus();
    }, 5000); // Check every 5 seconds

    return () => {
      clearInterval(networkCheckInterval);
      if (locationSubscriptionRef.current) {
        locationSubscriptionRef.current.remove();
      }
      if (regionChangeTimeoutRef.current) {
        clearTimeout(regionChangeTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (userLocation) {
      loadNearbyBikes();
    }
  }, [userLocation]);

  useEffect(() => {
    if (activeRental) {
      // Start tracking live location during active rental
      startLocationTracking();
      // Don't navigate away - show bike icon on map instead
      // navigation.navigate('ActiveRental' as never);
    } else {
      // Stop tracking when rental ends
      stopLocationTracking();
    }
  }, [activeRental]);

  const startLocationTracking = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;

      // Start watching position
      locationSubscriptionRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 2000, // Update every 2 seconds
          distanceInterval: 5, // Update every 5 meters
        },
        (location) => {
          const newLocation = {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          };
          setLiveLocation(newLocation);
          setUserLocation(newLocation);
          
          // Center map on user location if map ref exists
          if (mapRef.current && activeRental) {
            mapRef.current.animateToRegion({
              latitude: newLocation.latitude,
              longitude: newLocation.longitude,
              latitudeDelta: 0.01,
              longitudeDelta: 0.01,
            }, 500);
          }
        }
      );
    } catch (error) {
      console.error('Error starting location tracking:', error);
    }
  };

  const stopLocationTracking = () => {
    if (locationSubscriptionRef.current) {
      locationSubscriptionRef.current.remove();
      locationSubscriptionRef.current = null;
    }
    setLiveLocation(null);
  };

  const checkNetworkStatus = async () => {
    try {
      // Simple network check - try to reach a reliable endpoint
      const response = await fetch('https://www.google.com/favicon.ico', {
        method: 'HEAD',
        mode: 'no-cors',
        cache: 'no-cache',
      });
      setIsOnline(true);
    } catch (error) {
      // If fetch fails, we're likely offline
      // Also check if we can reach our API
      try {
        await api.get('/health', { timeout: 3000 });
        setIsOnline(true);
      } catch (apiError: any) {
        // Ignore 404 errors for health check - endpoint might not exist
        if (apiError.response?.status === 404) {
          setIsOnline(true); // Assume online if we got a response (even 404)
          return;
        }
        // Network error or timeout
        if (apiError.message?.includes('Network') || apiError.code === 'ECONNABORTED') {
          setIsOnline(false);
        } else {
          // Other errors might mean we're online but API is down
          setIsOnline(true);
        }
      }
    }
  };

  useEffect(() => {
    // Filter bikes by selected types
    if (selectedBikeTypes.length > 0) {
      setFilteredBikes(bikes.filter((b) => selectedBikeTypes.includes(b.type)));
    } else {
      // If no types selected, show all
      setFilteredBikes(bikes);
    }
  }, [bikes, selectedBikeTypes]);

  const toggleBikeType = (type: string) => {
    setSelectedBikeTypes((prev) => {
      if (prev.includes(type)) {
        // Remove if already selected
        return prev.filter((t) => t !== type);
      } else {
        // Add if not selected
        return [...prev, type];
      }
    });
  };

  // Animate filter modal in
  useEffect(() => {
    if (showFilterModal) {
      Animated.spring(filterModalSlideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 65,
        friction: 11,
      }).start();
    } else {
      // Reset animation when modal closes
      filterModalSlideAnim.setValue(-300);
    }
  }, [showFilterModal]);

  // Animate bike modal in
  useEffect(() => {
    if (selectedBike) {
      Animated.spring(bikeModalSlideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 65,
        friction: 11,
      }).start();
    } else {
      // Reset animation when modal closes
      bikeModalSlideAnim.setValue(600);
    }
  }, [selectedBike]);

  const closeFilterModal = () => {
    Animated.timing(filterModalSlideAnim, {
      toValue: -300,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setShowFilterModal(false);
    });
  };

  const closeBikeModal = () => {
    Animated.timing(bikeModalSlideAnim, {
      toValue: 600,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setSelectedBike(null);
    });
  };

  const requestLocationPermission = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Location permission is required to find nearby bikes'
        );
        setLoading(false);
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      setUserLocation({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to get location');
      setLoading(false);
    }
  };

  const loadNearbyBikes = async (region?: {
    latitude: number;
    longitude: number;
    latitudeDelta: number;
    longitudeDelta: number;
  }) => {
    if (!isOnline) return;

    // Use provided region or current region or user location
    const centerLat = region?.latitude || currentRegion?.latitude || userLocation?.latitude;
    const centerLng = region?.longitude || currentRegion?.longitude || userLocation?.longitude;
    
    if (!centerLat || !centerLng) return;

    // Calculate radius based on visible map area
    // latitudeDelta and longitudeDelta represent the span of the visible map
    // Convert to approximate radius in meters
    const latDelta = region?.latitudeDelta || currentRegion?.latitudeDelta || 0.01;
    const lngDelta = region?.longitudeDelta || currentRegion?.longitudeDelta || 0.01;
    
    // Rough conversion: 1 degree latitude ≈ 111,000 meters
    // For longitude, it varies by latitude, but we'll use an approximation
    const latRadius = (latDelta / 2) * 111000; // meters
    const lngRadius = (lngDelta / 2) * 111000 * Math.cos(centerLat * Math.PI / 180); // meters
    const radius = Math.max(latRadius, lngRadius); // Use the larger radius to cover the visible area

    try {
      const response = await api.get('/bikes/nearby', {
        params: {
          latitude: centerLat,
          longitude: centerLng,
          radius: Math.ceil(radius), // Round up to ensure we get all visible bikes
        },
      });
      setBikes(response.data.data);
    } catch (error) {
      if (!isOnline) {
        // Don't show error if offline - offline message will be shown
        return;
      }
      // Only show error if it's not a region change (to avoid spam)
      if (!region) {
        Alert.alert('Error', 'Failed to load bikes');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadNearbyBikes();
  };

  const handleBikePress = (bike: Bike) => {
    // Calculate distance from user location to bike
    if (userLocation && bike.currentLatitude && bike.currentLongitude) {
      const distance = calculateDistance(
        userLocation.latitude,
        userLocation.longitude,
        bike.currentLatitude,
        bike.currentLongitude
      );
      setSelectedBike({ ...bike, distance });
    } else {
      setSelectedBike(bike);
    }
  };

  // Haversine formula to calculate distance between two coordinates
  const calculateDistance = (
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number => {
    const R = 6371000; // Earth's radius in meters
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // Distance in meters
  };

  const handleStartRental = () => {
    if (!selectedBike) return;
    
    if (selectedBike.status !== 'AVAILABLE') {
      Alert.alert('Bike Unavailable', 'This bike is not available for rental');
      return;
    }
    
    // Navigate to QR scanner with bike ID
    navigation.navigate('QRScanner' as never, { bikeId: selectedBike.id } as never);
  };

  const handleRegionChangeComplete = (region: {
    latitude: number;
    longitude: number;
    latitudeDelta: number;
    longitudeDelta: number;
  }) => {
    // Update current region
    setCurrentRegion(region);
    
    // Debounce the API call to avoid too many requests while user is dragging/zooming
    if (regionChangeTimeoutRef.current) {
      clearTimeout(regionChangeTimeoutRef.current);
    }
    
    regionChangeTimeoutRef.current = setTimeout(() => {
      loadNearbyBikes(region);
    }, 500); // Wait 500ms after user stops moving/zooming
  };

  const centerOnUser = () => {
    if (userLocation && mapRef.current) {
      const region = {
        latitude: userLocation.latitude,
        longitude: userLocation.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      };
      mapRef.current.animateToRegion(region, 500);
      // Update region and load bikes after animation
      setTimeout(() => {
        handleRegionChangeComplete(region);
      }, 600);
    }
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

  const formatDistance = (distance?: number) => {
    if (!distance) return 'Unknown';
    if (distance < 1000) {
      return `${Math.round(distance)}m away`;
    }
    return `${(distance / 1000).toFixed(1)}km away`;
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Finding bikes near you...</Text>
      </View>
    );
  }

  if (!userLocation) {
    return (
      <View style={styles.errorContainer}>
        <EmptyState
          type="bikes"
          title="Location Required"
          message="We need your location to show bikes near you"
          actionLabel="Enable Location"
          onAction={requestLocationPermission}
        />
      </View>
    );
  }

  // Show offline message on map screen
  if (!isOnline) {
    return (
      <View style={styles.container}>
        {MapView ? (
          <MapView
            ref={mapRef}
            style={styles.map}
            initialRegion={{
              latitude: userLocation.latitude,
              longitude: userLocation.longitude,
              latitudeDelta: 0.01,
              longitudeDelta: 0.01,
            }}
            showsUserLocation={!activeRental}
            showsMyLocationButton={false}
            onRegionChangeComplete={handleRegionChangeComplete}
          >
            {/* Show bike icon for active rental even when offline */}
            {activeRental && liveLocation && (
              <Marker
                coordinate={{
                  latitude: liveLocation.latitude,
                  longitude: liveLocation.longitude,
                }}
                anchor={{ x: 0.5, y: 0.5 }}
              >
                <View style={[styles.markerContainer, styles.bikeMarkerContainer, { backgroundColor: colors.primary }]}>
                  <BikeIcon size={20} color={colors.surface} />
                </View>
              </Marker>
            )}
          </MapView>
        ) : (
          <View style={[styles.map, styles.noMapContainer]} />
        )}
        <View style={styles.offlineOverlay}>
          <View style={styles.offlineMessage}>
            <Text style={styles.offlineTitle}>No Internet Connection</Text>
            <Text style={styles.offlineText}>
              You need to be online to load the app. Please check your connection and try again.
            </Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Filter Button */}
      <TouchableOpacity
        style={styles.filterButton}
        onPress={() => {
          setShowFilterModal(true);
        }}
      >
        <FilterIcon size={24} color={colors.text} />
      </TouchableOpacity>

      {/* Map */}
      {MapView ? (
        <MapView
          ref={mapRef}
          style={styles.map}
          initialRegion={{
            latitude: userLocation.latitude,
            longitude: userLocation.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          }}
          showsUserLocation={!activeRental}
          showsMyLocationButton={false}
          onRegionChangeComplete={handleRegionChangeComplete}
        >
          {/* Show bike icon for active rental (live location) */}
          {activeRental && liveLocation && (
            <Marker
              coordinate={{
                latitude: liveLocation.latitude,
                longitude: liveLocation.longitude,
              }}
              anchor={{ x: 0.5, y: 0.5 }}
            >
              <View style={[styles.markerContainer, styles.bikeMarkerContainer, { backgroundColor: colors.primary }]}>
                <BikeIcon size={20} color={colors.surface} />
              </View>
            </Marker>
          )}
          
          {filteredBikes.map((bike) => {
            if (!bike.currentLatitude || !bike.currentLongitude) return null;
            return (
              <Marker
                key={bike.id}
                coordinate={{
                  latitude: bike.currentLatitude,
                  longitude: bike.currentLongitude,
                }}
                onPress={() => handleBikePress(bike)}
              >
                <View style={[
                  styles.markerContainer,
                  { backgroundColor: getBikeTypeColor(bike.type) }
                ]}>
                  <BikeIcon size={16} color={colors.surface} />
                </View>
              </Marker>
            );
          })}
        </MapView>
      ) : (
        <View style={[styles.map, styles.noMapContainer]}>
          <EmptyState
            type="bikes"
            title="Map Unavailable"
            message="Please use Android emulator or physical device to view the map"
            actionLabel="Load Bikes List"
            onAction={loadNearbyBikes}
          />
        </View>
      )}

      {/* Map Controls */}
      <View style={styles.mapControls}>
        <TouchableOpacity style={styles.controlButton} onPress={centerOnUser}>
          <LocationIcon size={22} color={colors.text} />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.controlButton, refreshing && styles.controlButtonDisabled]}
          onPress={handleRefresh}
          disabled={refreshing}
        >
          {refreshing ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <RefreshIcon size={22} color={colors.text} />
          )}
        </TouchableOpacity>
      </View>

      {/* Bike Count Badge */}
      <View style={styles.bikeBadge}>
        <BikeIcon size={16} color={colors.primary} />
        <Text style={styles.bikeBadgeText}>
          {filteredBikes.length} bike{filteredBikes.length !== 1 ? 's' : ''} nearby
        </Text>
      </View>

      {/* Selected Bike Modal */}
      <Modal
        visible={selectedBike !== null}
        animationType="none"
        transparent
        onRequestClose={closeBikeModal}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={closeBikeModal}
          />
          {selectedBike && (
            <Animated.View
              style={[
                styles.bikeSheet,
                {
                  transform: [{ translateY: bikeModalSlideAnim }],
                },
              ]}
            >
              <View style={styles.sheetHandle} />
              
              <View style={styles.sheetHeader}>
                <View style={styles.bikeHeaderInfo}>
                  <View style={[
                    styles.bikeTypeIndicator,
                    { backgroundColor: getBikeTypeColor(selectedBike.type) }
                  ]} />
                  <View>
                    <Text style={styles.bikeSheetCode}>{selectedBike.bikeCode}</Text>
                    <Text style={styles.bikeSheetType}>
                      {selectedBike.type.toLowerCase()} bike
                    </Text>
                  </View>
                </View>
                <TouchableOpacity onPress={closeBikeModal}>
                  <XIcon size={24} color={colors.textLight} />
                </TouchableOpacity>
              </View>

              <View style={styles.sheetContent}>
                <View style={styles.bikeStats}>
                  <View style={styles.bikeStat}>
                    <Text style={styles.bikeStatValue}>
                      ${((parseFloat(selectedBike.pricePerHour) || 0) / 60).toFixed(2)}
                    </Text>
                    <Text style={styles.bikeStatLabel}>per minute</Text>
                  </View>
                  <View style={styles.bikeStatDivider} />
                  <View style={styles.bikeStat}>
                    <Text style={styles.bikeStatValue}>
                      ${(parseFloat(selectedBike.startingPrice || '0')).toFixed(2)}
                    </Text>
                    <Text style={styles.bikeStatLabel}>start</Text>
                  </View>
                  <View style={styles.bikeStatDivider} />
                  <View style={styles.bikeStat}>
                    <Text style={styles.bikeStatValue}>
                      {formatDistance(selectedBike.distance).replace(' away', '')}
                    </Text>
                    <Text style={styles.bikeStatLabel}>distance</Text>
                  </View>
                </View>

                <Button
                  title="Scan to Ride"
                  onPress={handleStartRental}
                  disabled={selectedBike.status !== 'AVAILABLE'}
                  icon={<QRCodeIcon size={20} color={colors.surface} />}
                  style={styles.rideButton}
                />
              </View>
            </Animated.View>
          )}
        </View>
      </Modal>

      {/* Filter Modal */}
      <Modal
        visible={showFilterModal}
        animationType="none"
        transparent
        onRequestClose={closeFilterModal}
      >
        <SafeAreaView style={styles.filterModalContainer} edges={['top']}>
          <TouchableOpacity
            style={styles.filterModalBackdrop}
            activeOpacity={1}
            onPress={closeFilterModal}
          />
          <Animated.View
            style={[
              styles.filterModalContent,
              {
                transform: [{ translateY: filterModalSlideAnim }],
              },
            ]}
          >
            <View style={styles.filterModalHeader}>
              <Text style={styles.filterModalTitle}>Filter Bikes</Text>
              <TouchableOpacity onPress={closeFilterModal}>
                <XIcon size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            <View style={styles.filterModalBody}>
              <View style={styles.filterButtonsRow}>
                {BIKE_TYPES.map((type) => {
                  const isSelected = selectedBikeTypes.includes(type.value);
                  return (
                    <TouchableOpacity
                      key={type.value}
                      style={[
                        styles.filterTypeButton,
                        isSelected && styles.filterTypeButtonSelected
                      ]}
                      onPress={() => toggleBikeType(type.value)}
                    >
                      <Text style={styles.filterTypeButtonIcon}>{type.icon}</Text>
                      <Text style={[
                        styles.filterTypeButtonLabel,
                        isSelected && styles.filterTypeButtonLabelSelected
                      ]}>{type.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </Animated.View>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  loadingText: {
    marginTop: spacing.md,
    fontSize: typography.sizes.md,
    color: colors.textLight,
  },
  errorContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  filterButton: {
    position: 'absolute',
    top: spacing.xxl,
    right: spacing.md,
    zIndex: 10,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.md,
  },
  filterBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBadgeText: {
    color: colors.surface,
    fontSize: typography.sizes.xs,
    fontWeight: '600',
  },
  filterModalContainer: {
    flex: 1,
    justifyContent: 'flex-start',
  },
  filterModalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.overlay,
    zIndex: 1,
  },
  filterModalContent: {
    backgroundColor: colors.surface,
    borderBottomLeftRadius: borderRadius.xl,
    borderBottomRightRadius: borderRadius.xl,
    paddingTop: spacing.xl,
    maxHeight: '50%',
    zIndex: 2,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  filterModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    paddingTop: spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  filterModalTitle: {
    fontSize: typography.sizes.xl,
    fontWeight: '600',
    color: colors.textDark,
  },
  filterModalBody: {
    padding: spacing.lg,
  },
  filterButtonsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    justifyContent: 'space-between',
  },
  filterTypeButton: {
    flex: 1,
    aspectRatio: 1,
    backgroundColor: colors.background,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    gap: spacing.sm,
  },
  filterTypeButtonSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterTypeButtonIcon: {
    fontSize: 32,
  },
  filterTypeButtonLabel: {
    fontSize: typography.sizes.sm,
    color: colors.textDark,
    fontWeight: '500',
  },
  filterTypeButtonLabelSelected: {
    color: colors.surface,
  },
  map: {
    flex: 1,
  },
  noMapContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapControls: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.md,
    gap: spacing.sm,
  },
  controlButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.md,
  },
  controlButtonDisabled: {
    opacity: 0.7,
  },
  bikeBadge: {
    position: 'absolute',
    bottom: spacing.md,
    left: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.full,
    gap: spacing.xs,
    ...shadows.sm,
  },
  bikeBadgeText: {
    fontSize: typography.sizes.sm,
    color: colors.text,
    fontWeight: '500',
  },
  markerContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surface,
    ...shadows.sm,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.overlay,
    zIndex: 1,
  },
  bikeSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    paddingBottom: spacing.xl,
    zIndex: 2,
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  bikeHeaderInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  bikeTypeIndicator: {
    width: 4,
    height: 40,
    borderRadius: 2,
  },
  bikeSheetCode: {
    fontSize: typography.sizes.xl,
    fontWeight: '600',
    color: colors.textDark,
  },
  bikeSheetType: {
    fontSize: typography.sizes.sm,
    color: colors.textLight,
    textTransform: 'capitalize',
  },
  sheetContent: {
    padding: spacing.lg,
    paddingTop: 0,
  },
  bikeStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  bikeStat: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  bikeStatValue: {
    fontSize: typography.sizes.xl,
    fontWeight: '600',
    color: colors.textDark,
  },
  bikeStatLabel: {
    fontSize: typography.sizes.sm,
    color: colors.textLight,
  },
  bikeStatDivider: {
    width: 1,
    height: 40,
    backgroundColor: colors.border,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginBottom: spacing.xs,
  },
  rideButton: {
    marginTop: spacing.sm,
  },
  bikeMarkerContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: colors.surface,
  },
  offlineOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  offlineMessage: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    margin: spacing.lg,
    maxWidth: '80%',
    alignItems: 'center',
  },
  offlineTitle: {
    fontSize: typography.sizes.xl,
    fontWeight: '600',
    color: colors.textDark,
    marginBottom: spacing.md,
  },
  offlineText: {
    fontSize: typography.sizes.md,
    color: colors.textLight,
    textAlign: 'center',
    lineHeight: 22,
  },
});
