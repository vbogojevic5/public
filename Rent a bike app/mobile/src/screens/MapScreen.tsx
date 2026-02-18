import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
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
  TextInput,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import api from '../services/api';
import { useRentalStore } from '../store/rentalStore';
import { spacing, typography, borderRadius, shadows, type ColorPalette } from '../theme';
import { useTheme } from '../context/ThemeContext';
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
import { MapView, Marker, Circle, Polyline } from '../utils/maps';
import { useCreditsStore } from '../store/creditsStore';
import { MIN_CREDITS_TO_START_RENTAL } from '../utils/constants';
import {
  fetchPlaceAutocomplete,
  fetchPlaceDetails,
  fetchDirections,
  type PlaceSuggestion,
} from '../services/googleMaps';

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

interface ParkingZone {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius: number;
  description?: string;
}

interface ActiveReservation {
  id: string;
  bikeId: string;
  startTime: string;
  expiryTime: string;
  status: string;
  bike: {
    id: string;
    bikeCode: string;
    type: string;
    pricePerHour: string;
    startingPrice?: string;
    status: string;
    currentLatitude: number | null;
    currentLongitude: number | null;
  };
}

const BIKE_TYPES = [
  { value: 'CITY', label: 'City' },
  { value: 'ELECTRIC', label: 'Electric' },
  { value: 'MOUNTAIN', label: 'Mountain' },
];

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const RESERVATION_MAX_MINUTES = 10;

export default function MapScreen() {
  const [bikes, setBikes] = useState<Bike[]>([]);
  const [filteredBikes, setFilteredBikes] = useState<Bike[]>([]);
  const [parkingZones, setParkingZones] = useState<ParkingZone[]>([]);
  const [loading, setLoading] = useState(true);
  const [reserving, setReserving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [userLocation, setUserLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [selectedBike, setSelectedBike] = useState<Bike | null>(null);
  const [selectedBikeTypes, setSelectedBikeTypes] = useState<string[]>(['CITY', 'ELECTRIC', 'MOUNTAIN']); 
  const [showFilterModal, setShowFilterModal] = useState(false);
  const filterModalSlideAnim = useRef(new Animated.Value(-300)).current; 
  const bikeModalSlideAnim = useRef(new Animated.Value(600)).current; 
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
  const [activeReservation, setActiveReservation] = useState<ActiveReservation | null>(null);
  const [reservationTicker, setReservationTicker] = useState(0); 
  const reservationLocalStartMs = useRef<number | null>(null); 
  const [reservedBikeCoords, setReservedBikeCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [cancellingReservation, setCancellingReservation] = useState(false);
  const [rentalTicker, setRentalTicker] = useState(0); 
  const [routePoints, setRoutePoints] = useState<{ latitude: number; longitude: number }[]>([]);
  const [currentRideDistanceMeters, setCurrentRideDistanceMeters] = useState(0);
  const [destinationQuery, setDestinationQuery] = useState('');
  const [destinationSuggestions, setDestinationSuggestions] = useState<PlaceSuggestion[]>([]);
  const [selectedDestination, setSelectedDestination] = useState<{
    lat: number;
    lng: number;
    description: string;
  } | null>(null);
  const [destinationRoutePoints, setDestinationRoutePoints] = useState<
    { latitude: number; longitude: number }[]
  >([]);
  const [loadingDirections, setLoadingDirections] = useState(false);
  const destinationAutocompleteRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const navigation = useNavigation();
  const { colors } = useTheme();
  const styles = useMemo(() => StyleSheet.create(createMapStyles(colors)), [colors]);
  const { activeRental, checkActiveRental } = useRentalStore();

  
  useFocusEffect(
    useCallback(() => {
      return () => {
        setSelectedBike(null);
        bikeModalSlideAnim.setValue(600);
      };
    }, [])
  );
  const { fetchBalance } = useCreditsStore();
  const mapRef = useRef<any>(null);
  const insets = useSafeAreaInsets();
  const locationSubscriptionRef = useRef<Location.LocationSubscription | null>(null);
  const regionChangeTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const rentalElapsedSyncRef = useRef<{ serverElapsed: number; clientTime: number } | null>(null);

  
  const calculateDistance = (
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number => {
    const R = 6371000;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const calculateRouteDistanceMeters = (
    points: { latitude: number; longitude: number }[]
  ): number => {
    if (points.length < 2) return 0;
    let total = 0;
    for (let i = 1; i < points.length; i++) {
      total += calculateDistance(
        points[i - 1].latitude,
        points[i - 1].longitude,
        points[i].latitude,
        points[i].longitude
      );
    }
    return Math.round(total);
  };

  const checkActiveReservation = async () => {
    try {
      const res = await api.get('/reservations/active');
      const data = res.data?.data ?? null;
      setActiveReservation(data);
      if (!data) {
        reservationLocalStartMs.current = null;
        setReservedBikeCoords(null);
      }
    } catch (e) {
      setActiveReservation(null);
      reservationLocalStartMs.current = null;
      setReservedBikeCoords(null);
    }
  };

  useEffect(() => {
    requestLocationPermission();
    checkActiveRental();
    checkActiveReservation();
    checkNetworkStatus();
    
    
    const networkCheckInterval = setInterval(() => {
      checkNetworkStatus();
    }, 5000); 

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
      
      if (!activeReservation && !activeRental) {
        loadNearbyBikes();
        loadParkingZones();
      }
    }
  }, [userLocation, activeReservation, activeRental]);

  const loadParkingZones = async () => {
    if (!isOnline) return;
    
    try {
      const response = await api.get('/parking-zones');
      setParkingZones(response.data.data || []);
    } catch (error) {
      
      console.error('Failed to load parking zones:', error);
    }
  };

  useEffect(() => {
    if (activeRental) {
      
      startLocationTracking();
      
      checkActiveReservation();
      
      
    } else {
      
      stopLocationTracking();
    }
  }, [activeRental]);

  const startLocationTracking = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;

      
      locationSubscriptionRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 2000, 
          distanceInterval: 5, 
        },
        (location) => {
          const newLocation = {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          };
          setLiveLocation(newLocation);
          setUserLocation(newLocation);
          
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
    setRoutePoints([]);
    setCurrentRideDistanceMeters(0);
  };

  
  const fetchRouteForActiveRental = useCallback(async () => {
    if (!activeRental?.id) return;
    try {
      const res = await api.get(`/rentals/${activeRental.id}/location-history`);
      const locations = res.data?.data?.locations ?? [];
      const points = locations.map((l: { latitude: string | number; longitude: string | number }) => ({
        latitude: Number(l.latitude),
        longitude: Number(l.longitude),
      }));
      setRoutePoints(points);
      setCurrentRideDistanceMeters(calculateRouteDistanceMeters(points));
    } catch (e) {
      
    }
  }, [activeRental?.id]);

  useEffect(() => {
    if (!activeRental?.id) return;
    fetchRouteForActiveRental();
    const interval = setInterval(fetchRouteForActiveRental, 15000);
    return () => clearInterval(interval);
  }, [activeRental?.id, fetchRouteForActiveRental]);
  
  
  useEffect(() => {
    if (!activeRental?.id || activeRental.pausedAt) return;

    const sendLocation = async () => {
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status !== 'granted') return;
        const loc = await Location.getCurrentPositionAsync({});
        await api.post(`/rentals/${activeRental.id}/location`, {
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        });
        
        setTimeout(() => fetchRouteForActiveRental(), 1500);
      } catch (e) {
        
      }
    };

    sendLocation(); 
    const interval = setInterval(sendLocation, 5000);
    return () => clearInterval(interval);
  }, [activeRental?.id, activeRental?.pausedAt, fetchRouteForActiveRental]);

  const checkNetworkStatus = async () => {
    try {
      
      const response = await fetch('https://www.google.com/favicon.ico', {
        method: 'HEAD',
        mode: 'no-cors',
        cache: 'no-cache',
      });
      setIsOnline(true);
    } catch (error) {
      
      
      try {
        await api.get('/health', { timeout: 3000 });
        setIsOnline(true);
      } catch (apiError: any) {
        
        if (apiError.response?.status === 404) {
          setIsOnline(true); 
          return;
        }
        
        if (apiError.message?.includes('Network') || apiError.code === 'ECONNABORTED') {
          setIsOnline(false);
        } else {
          
          setIsOnline(true);
        }
      }
    }
  };

  useEffect(() => {
    
    if (selectedBikeTypes.length > 0) {
      setFilteredBikes(bikes.filter((b) => selectedBikeTypes.includes(b.type)));
    } else {
      setFilteredBikes([]);
    }
  }, [bikes, selectedBikeTypes]);

  
  useEffect(() => {
    if (!activeReservation) return;
    const interval = setInterval(async () => {
      setReservationTicker((t) => t + 1);
      const now = Date.now();
      const localStart = reservationLocalStartMs.current;
      const remainingMs = localStart != null
        ? Math.max(0, RESERVATION_MAX_MINUTES * 60 * 1000 - (now - localStart))
        : Math.max(0, new Date(activeReservation.expiryTime).getTime() - now);
      if (remainingMs <= 0) {
        try {
          await api.delete(`/reservations/${activeReservation.id}`);
        } catch (_) {}
        checkActiveReservation();
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [activeReservation?.id, activeReservation?.expiryTime]);

  
  useEffect(() => {
    if (!activeRental || typeof activeRental.elapsedSeconds !== 'number') return;
    rentalElapsedSyncRef.current = {
      serverElapsed: activeRental.elapsedSeconds,
      clientTime: Date.now(),
    };
  }, [activeRental?.id, activeRental?.elapsedSeconds]);

  
  useEffect(() => {
    if (!activeRental) return;
    const interval = setInterval(() => {
      setRentalTicker((t) => t + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [activeRental?.id]);

  useEffect(() => {
    if (!activeRental || destinationQuery.trim().length < 2) {
      setDestinationSuggestions([]);
      return;
    }
    if (destinationAutocompleteRef.current) clearTimeout(destinationAutocompleteRef.current);
    destinationAutocompleteRef.current = setTimeout(async () => {
      const lat = liveLocation?.latitude ?? userLocation?.latitude;
      const lng = liveLocation?.longitude ?? userLocation?.longitude;
      const list = await fetchPlaceAutocomplete(destinationQuery, lat ?? undefined, lng ?? undefined);
      setDestinationSuggestions(list);
    }, 300);
    return () => {
      if (destinationAutocompleteRef.current) clearTimeout(destinationAutocompleteRef.current);
    };
  }, [activeRental, destinationQuery, liveLocation?.latitude, liveLocation?.longitude, userLocation?.latitude, userLocation?.longitude]);

  const handleSelectDestination = useCallback(
    async (suggestion: PlaceSuggestion) => {
      setDestinationSuggestions([]);
      setDestinationQuery(suggestion.description);
      const details = await fetchPlaceDetails(suggestion.placeId);
      if (!details) return;
      setSelectedDestination({
        lat: details.lat,
        lng: details.lng,
        description: suggestion.description,
      });
      const origin = liveLocation ?? userLocation;
      if (!origin) return;
      setLoadingDirections(true);
      try {
        const points = await fetchDirections(
          origin.latitude,
          origin.longitude,
          details.lat,
          details.lng
        );
        setDestinationRoutePoints(points);
      } finally {
        setLoadingDirections(false);
      }
    },
    [liveLocation, userLocation]
  );

  useEffect(() => {
    if (!activeRental) {
      setDestinationQuery('');
      setDestinationSuggestions([]);
      setSelectedDestination(null);
      setDestinationRoutePoints([]);
    }
  }, [activeRental]);

  const toggleBikeType = (type: string) => {
    setSelectedBikeTypes((prev) => {
      if (prev.includes(type)) {
        
        return prev.filter((t) => t !== type);
      } else {
        
        return [...prev, type];
      }
    });
  };

  
  useEffect(() => {
    if (showFilterModal) {
      Animated.spring(filterModalSlideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 65,
        friction: 11,
      }).start();
    } else {
      
      filterModalSlideAnim.setValue(-300);
    }
  }, [showFilterModal]);

  
  useEffect(() => {
    if (selectedBike) {
      Animated.spring(bikeModalSlideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 65,
        friction: 11,
      }).start();
    } else {
      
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

    
    const centerLat = region?.latitude || currentRegion?.latitude || userLocation?.latitude;
    const centerLng = region?.longitude || currentRegion?.longitude || userLocation?.longitude;
    
    if (!centerLat || !centerLng) return;

    
    
    
    const latDelta = region?.latitudeDelta || currentRegion?.latitudeDelta || 0.01;
    const lngDelta = region?.longitudeDelta || currentRegion?.longitudeDelta || 0.01;
    
    
    
    const latRadius = (latDelta / 2) * 111000; 
    const lngRadius = (lngDelta / 2) * 111000 * Math.cos(centerLat * Math.PI / 180); 
    const radius = Math.max(latRadius, lngRadius); 

    try {
      const response = await api.get('/bikes/nearby', {
        params: {
          latitude: centerLat,
          longitude: centerLng,
          radius: Math.ceil(radius), 
        },
      });
      setBikes(response.data.data);
    } catch (error) {
      if (!isOnline) {
        
        return;
      }
      
      if (!region) {
        Alert.alert('Error', 'Failed to load bikes');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRefresh = () => {
    if (activeReservation) {
      checkActiveReservation();
      return;
    }
    if (activeRental) {
      checkActiveRental();
      return;
    }
    setRefreshing(true);
    loadNearbyBikes();
  };

  const handleBikePress = (bike: Bike) => {
    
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

  const handleStartRental = async () => {
    if (!selectedBike) return;

    if (selectedBike.status !== 'AVAILABLE') {
      Alert.alert('Bike Unavailable', 'This bike is not available for rental');
      return;
    }

    const balance = await fetchBalance();
    if (balance < MIN_CREDITS_TO_START_RENTAL) {
      Alert.alert(
        'Insufficient Credits',
        `You need at least $${MIN_CREDITS_TO_START_RENTAL} in credits to start a rental. Please add credits first.`
      );
      return;
    }

    navigation.navigate('QRScanner' as never, { bikeId: selectedBike.id } as never);
  };

  const handleReserve = async () => {
    if (!selectedBike) return;

    if (selectedBike.status !== 'AVAILABLE') {
      Alert.alert('Bike Unavailable', 'This bike is not available for reservation');
      return;
    }

    setReserving(true);
    try {
      reservationLocalStartMs.current = Date.now();
      if (selectedBike.currentLatitude != null && selectedBike.currentLongitude != null) {
        setReservedBikeCoords({
          latitude: selectedBike.currentLatitude,
          longitude: selectedBike.currentLongitude,
        });
      }
      await api.post('/reservations', {
        bikeId: selectedBike.id,
        maxDurationMinutes: RESERVATION_MAX_MINUTES,
      });
      closeBikeModal();
      Alert.alert(
        'Bike Reserved',
        `This bike is reserved for you for ${RESERVATION_MAX_MINUTES} minutes. Scan the QR code to start your ride before it expires.`
      );
      await checkActiveReservation();
    } catch (err: any) {
      Alert.alert(
        'Error',
        err.response?.data?.message || 'Failed to reserve bike. Please try again.'
      );
    } finally {
      setReserving(false);
    }
  };

  const handleCancelReservation = () => {
    if (!activeReservation) return;
    Alert.alert(
      'Cancel reservation',
      'Are you sure you want to cancel this reservation?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes',
          onPress: async () => {
            setCancellingReservation(true);
            try {
              await api.delete(`/reservations/${activeReservation.id}`);
              await checkActiveReservation();
            } catch (e: any) {
              Alert.alert('Error', e.response?.data?.message || 'Failed to cancel reservation');
            } finally {
              setCancellingReservation(false);
            }
          },
        },
      ]
    );
  };

  const handleScanReservedBike = () => {
    if (!activeReservation?.bike) return;
    navigation.navigate('QRScanner' as never, { bikeId: activeReservation.bike.id } as never);
  };

  const handleRegionChangeComplete = (region: {
    latitude: number;
    longitude: number;
    latitudeDelta: number;
    longitudeDelta: number;
  }) => {
    
    setCurrentRegion(region);
    if (activeReservation || activeRental || selectedBike) return; 
    
    
    if (regionChangeTimeoutRef.current) {
      clearTimeout(regionChangeTimeoutRef.current);
    }
    
    regionChangeTimeoutRef.current = setTimeout(() => {
      loadNearbyBikes(region);
    }, 500); 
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
      
      setTimeout(() => {
        handleRegionChangeComplete(region);
      }, 600);
    }
  };

  
  const bikesToShow = useMemo((): Bike[] => {
    if (activeRental) return [];
    if (!activeReservation?.bike) return filteredBikes;
    const b = activeReservation.bike;
    const lat = b.currentLatitude ?? reservedBikeCoords?.latitude ?? null;
    const lng = b.currentLongitude ?? reservedBikeCoords?.longitude ?? null;
    const bike: Bike = {
      id: b.id,
      bikeCode: b.bikeCode,
      type: b.type,
      pricePerHour: b.pricePerHour,
      startingPrice: b.startingPrice,
      status: b.status,
      currentLatitude: lat,
      currentLongitude: lng,
    };
    if (userLocation && lat != null && lng != null) {
      bike.distance = calculateDistance(
        userLocation.latitude,
        userLocation.longitude,
        lat,
        lng
      );
    }
    return [bike];
  }, [activeRental, activeReservation, filteredBikes, userLocation, reservedBikeCoords]);

  const reservationRemainingMs = activeReservation
    ? (() => {
        const localStart = reservationLocalStartMs.current;
        const now = Date.now();
        if (localStart != null) {
          return Math.max(0, RESERVATION_MAX_MINUTES * 60 * 1000 - (now - localStart));
        }
        return Math.max(0, new Date(activeReservation.expiryTime).getTime() - now);
      })()
    : 0;
  const reservationTimeMinutes = Math.floor(reservationRemainingMs / 60000);
  const reservationTimeSeconds = Math.floor((reservationRemainingMs % 60000) / 1000);
  const reservationTimeFormatted = `${reservationTimeMinutes}:${String(reservationTimeSeconds).padStart(2, '0')}`;

  
  const rentalElapsedSeconds = activeRental
    ? (() => {
        const sync = rentalElapsedSyncRef.current;
        if (sync) {
          return Math.max(
            0,
            sync.serverElapsed + Math.floor((Date.now() - sync.clientTime) / 1000)
          );
        }
        return typeof activeRental.elapsedSeconds === 'number'
          ? Math.max(0, activeRental.elapsedSeconds)
          : 0;
      })()
    : 0;
  const rentalElapsedMinutes = Math.floor(rentalElapsedSeconds / 60);
  const rentalElapsedSecs = rentalElapsedSeconds % 60;
  const rentalTimeFormatted = `${rentalElapsedMinutes}:${String(rentalElapsedSecs).padStart(2, '0')}`;
  const displayRideDistanceMeters = useMemo(() => {
    let total = currentRideDistanceMeters;
    if (liveLocation && routePoints.length > 0) {
      const last = routePoints[routePoints.length - 1];
      total += calculateDistance(last.latitude, last.longitude, liveLocation.latitude, liveLocation.longitude);
    }
    return total;
  }, [currentRideDistanceMeters, liveLocation, routePoints]);
  const rentalCurrentPrice = activeRental
    ? parseFloat(activeRental.bike?.startingPrice || '0') +
      (rentalElapsedSeconds / 3600) * parseFloat(activeRental.bike?.pricePerHour || '0')
    : 0;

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
            {}
            {activeRental && liveLocation && (
              <Marker
                coordinate={{
                  latitude: liveLocation.latitude,
                  longitude: liveLocation.longitude,
                }}
                anchor={{ x: 0.5, y: 0.5 }}
              >
                <View style={[styles.markerContainer, styles.bikeMarkerContainer, { backgroundColor: getBikeTypeColor(activeRental.bike?.type) }]}>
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
      {activeRental && (
        <View style={[styles.destinationSearchContainer, { paddingTop: insets.top + spacing.sm }]}>
          <View style={styles.destinationSearchBar}>
            <MapPinIcon size={20} color={colors.textLight} />
            <TextInput
              style={styles.destinationSearchInput}
              placeholder="Where do you want to go?"
              placeholderTextColor={colors.textLight}
              value={destinationQuery}
              onChangeText={setDestinationQuery}
              editable={!loadingDirections}
            />
            {loadingDirections && (
              <ActivityIndicator size="small" color={colors.primary} style={styles.destinationSearchLoader} />
            )}
          </View>
          {destinationSuggestions.length > 0 && (
            <View style={styles.destinationSuggestions}>
              {destinationSuggestions.map((s) => (
                <TouchableOpacity
                  key={s.placeId}
                  style={styles.destinationSuggestionItem}
                  onPress={() => handleSelectDestination(s)}
                  activeOpacity={0.7}
                >
                  <MapPinIcon size={18} color={colors.textLight} />
                  <Text style={styles.destinationSuggestionText} numberOfLines={1}>
                    {s.description}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      )}
      {!activeRental && (
        <TouchableOpacity
          style={styles.filterButton}
          onPress={() => setShowFilterModal(true)}
        >
          <FilterIcon size={24} color={colors.text} />
        </TouchableOpacity>
      )}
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
          {}
          {activeRental && liveLocation && (
            <Marker
              coordinate={{
                latitude: liveLocation.latitude,
                longitude: liveLocation.longitude,
              }}
              anchor={{ x: 0.5, y: 0.5 }}
            >
              <View style={[styles.markerContainer, styles.bikeMarkerContainer, { backgroundColor: getBikeTypeColor(activeRental.bike?.type) }]}>
                <BikeIcon size={20} color={colors.surface} />
              </View>
            </Marker>
          )}
          {}
          {activeRental && Polyline && (() => {
            const coords = liveLocation ? [...routePoints, liveLocation] : routePoints;
            return coords.length >= 2 ? (
              <Polyline
                coordinates={coords}
                strokeColor={colors.primary}
                strokeWidth={4}
              />
            ) : null;
          })()}
          {activeRental && destinationRoutePoints.length >= 2 && Polyline && (
            <Polyline
              coordinates={destinationRoutePoints}
              strokeColor={colors.success}
              strokeWidth={4}
            />
          )}
          {activeRental && selectedDestination && Marker && (
            <Marker
              coordinate={{
                latitude: selectedDestination.lat,
                longitude: selectedDestination.lng,
              }}
              anchor={{ x: 0.5, y: 1 }}
            >
              <View style={[styles.markerContainer, { backgroundColor: colors.success }]}>
                <MapPinIcon size={16} color={colors.surface} />
              </View>
            </Marker>
          )}
          {parkingZones.map((zone) => (
            <Circle
              key={zone.id}
              center={{
                latitude: Number(zone.latitude),
                longitude: Number(zone.longitude),
              }}
              radius={zone.radius}
              strokeWidth={2}
              strokeColor="#9D00FF"
              fillColor="#9D00FF25"
            />
          ))}
          
          {bikesToShow.map((bike) => {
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

      {}
      <View style={[styles.bottomOverlay, { paddingBottom: insets.bottom || spacing.md }]}>
        {activeRental && (
          <Card style={styles.reservationCard} variant="elevated">
            <View style={styles.reservationCardHeader}>
              <BikeIcon size={20} color={getBikeTypeColor(activeRental.bike?.type)} />
              <Text style={styles.reservationCardTitle}>
                Riding: {activeRental.bike?.bikeCode ?? '—'}
              </Text>
            </View>
            <View style={styles.reservationCardStats}>
              <View style={styles.reservationStat}>
                <Text style={styles.reservationStatValue}>{rentalTimeFormatted}</Text>
                <Text style={styles.reservationStatLabel}>Time</Text>
              </View>
              <View style={styles.reservationStatDivider} />
              <View style={styles.reservationStat}>
                <Text style={styles.reservationStatValue}>
                  {(displayRideDistanceMeters / 1000).toFixed(2)}
                </Text>
                <Text style={styles.reservationStatLabel}>km</Text>
              </View>
              <View style={styles.reservationStatDivider} />
              <View style={styles.reservationStat}>
                <Text style={styles.reservationStatValue}>
                  ${rentalCurrentPrice.toFixed(2)}
                </Text>
                <Text style={styles.reservationStatLabel}>Price</Text>
              </View>
            </View>
            <Button
              title="End rental"
              onPress={() => (navigation as any).navigate('ActiveRental')}
              style={styles.reservationCardButton}
            />
          </Card>
        )}
        {!activeRental && activeReservation && (
          <Card style={styles.reservationCard} variant="elevated">
            <View style={styles.reservationCardHeader}>
              <BikeIcon size={20} color={getBikeTypeColor(activeReservation.bike.type)} />
              <Text style={styles.reservationCardTitle}>
                Reserved: {activeReservation.bike.bikeCode}
              </Text>
            </View>
            <View style={styles.reservationCardStats}>
              <View style={styles.reservationStat}>
                <Text style={styles.reservationStatValue}>{reservationTimeFormatted}</Text>
                <Text style={styles.reservationStatLabel}>Time left</Text>
              </View>
              <View style={styles.reservationStatDivider} />
              <View style={styles.reservationStat}>
                <Text style={styles.reservationStatValue}>0.00</Text>
                <Text style={styles.reservationStatLabel}>km</Text>
              </View>
              <View style={styles.reservationStatDivider} />
              <View style={styles.reservationStat}>
                <Text style={styles.reservationStatValue}>$0.00</Text>
                <Text style={styles.reservationStatLabel}>Price</Text>
              </View>
            </View>
            <View style={styles.rideButtonsRow}>
              <Button
                title="Scan QR code"
                onPress={handleScanReservedBike}
                icon={<QRCodeIcon size={18} color={colors.surface} />}
                style={styles.rideButton}
              />
              <Button
                title={cancellingReservation ? 'Cancelling...' : 'Cancel'}
                onPress={handleCancelReservation}
                disabled={cancellingReservation}
                loading={reserving}
                variant="outline"
                style={styles.rideButtonCancelReservation}
              />
            </View>
          </Card>
        )}
        <View style={styles.mapControlsRow}>
          {!activeRental ? (
            <View style={styles.bikeBadge}>
              <BikeIcon size={16} color={colors.primary} />
              <Text style={styles.bikeBadgeText}>
                {bikesToShow.length} bike{bikesToShow.length !== 1 ? 's' : ''} nearby
              </Text>
            </View>
          ) : (
            <View style={styles.bikeBadgePlaceholder} />
          )}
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
        </View>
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

                <View style={styles.rideButtonsRow}>
                  <Button
                    title="Scan to Ride"
                    onPress={handleStartRental}
                    disabled={selectedBike.status !== 'AVAILABLE'}
                    icon={<QRCodeIcon size={20} color={colors.surface} />}
                    style={styles.rideButton}
                  />
                  <Button
                    title={reserving ? 'Reserving...' : 'Reserve'}
                    onPress={handleReserve}
                    disabled={selectedBike.status !== 'AVAILABLE' || reserving}
                    loading={reserving}
                    variant="outline"
                    style={styles.rideButton}
                  />
                </View>
              </View>
            </Animated.View>
          )}
        </View>
      </Modal>

      {}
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
                  const bikeColor = getBikeTypeColor(type.value);
                  return (
                    <TouchableOpacity
                      key={type.value}
                      style={[
                        styles.filterTypeButton,
                        isSelected && styles.filterTypeButtonSelected
                      ]}
                      onPress={() => toggleBikeType(type.value)}
                    >
                      <View style={[
                        styles.filterTypeIconContainer,
                        { backgroundColor: isSelected ? bikeColor + '25' : bikeColor + '25' }
                      ]}>
                        <BikeIcon
                          size={24}
                          color={isSelected ? bikeColor : bikeColor}
                        />
                      </View>
                      <Text style={[
                        styles.filterTypeButtonLabel,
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

function createMapStyles(c: ColorPalette) {
  return {
    container: { flex: 1, backgroundColor: c.background },
    loadingContainer: {
      flex: 1,
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
      backgroundColor: c.background,
    },
    loadingText: {
      marginTop: spacing.md,
      fontSize: typography.sizes.md,
      color: c.textLight,
    },
    errorContainer: { flex: 1, backgroundColor: c.background },
    destinationSearchContainer: {
      position: 'absolute' as const,
      top: 0,
      left: 0,
      right: 0,
      zIndex: 10,
      paddingHorizontal: spacing.md,
      paddingBottom: spacing.sm,
    },
    destinationSearchBar: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      backgroundColor: c.surface,
      borderRadius: borderRadius.lg,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      gap: spacing.sm,
      ...shadows.md,
    },
    destinationSearchInput: {
      flex: 1,
      fontSize: typography.sizes.md,
      color: c.textDark,
      paddingVertical: spacing.xs,
    },
    destinationSearchLoader: {
      marginLeft: spacing.xs,
    },
    destinationSuggestions: {
      marginTop: spacing.xs,
      backgroundColor: c.surface,
      borderRadius: borderRadius.md,
      overflow: 'hidden' as const,
      ...shadows.md,
    },
    destinationSuggestionItem: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.md,
      gap: spacing.sm,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    destinationSuggestionText: {
      flex: 1,
      fontSize: typography.sizes.md,
      color: c.textDark,
    },
    filterButton: {
      position: 'absolute' as const,
      top: spacing.xxl,
      right: spacing.md,
      zIndex: 10,
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: c.surface,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      ...shadows.md,
    },
    filterBadge: {
      position: 'absolute' as const,
      top: -4,
      right: -4,
      width: 20,
      height: 20,
      borderRadius: 10,
      backgroundColor: c.error,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
    },
    filterBadgeText: {
      color: c.surface,
      fontSize: typography.sizes.xs,
      fontWeight: '600' as const,
    },
    filterModalContainer: {
      flex: 1,
      justifyContent: 'flex-start' as const,
    },
    filterModalBackdrop: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: c.overlay,
      zIndex: 1,
    },
    filterModalContent: {
      backgroundColor: c.surface,
      borderBottomLeftRadius: borderRadius.xl,
      borderBottomRightRadius: borderRadius.xl,
      paddingTop: spacing.xl,
      maxHeight: '50%',
      zIndex: 2,
      position: 'absolute' as const,
      top: 0,
      left: 0,
      right: 0,
    },
    filterModalHeader: {
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      alignItems: 'center' as const,
      padding: spacing.lg,
      paddingTop: spacing.xl,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    filterModalTitle: {
      fontSize: typography.sizes.xl,
      fontWeight: '600' as const,
      color: c.textDark,
    },
    filterModalBody: { padding: spacing.lg },
    filterButtonsRow: {
      flexDirection: 'row' as const,
      gap: spacing.md,
      justifyContent: 'space-between' as const,
    },
    filterTypeButton: {
      flex: 1,
      aspectRatio: 1,
      backgroundColor: c.background,
      borderRadius: borderRadius.lg,
      borderWidth: 2,
      borderColor: c.border,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      padding: spacing.md,
      gap: spacing.sm,
    },
    filterTypeButtonSelected: {
      borderColor: c.primary,
      backgroundColor: c.background,
    },
    filterTypeIconContainer: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      marginBottom: spacing.sm,
    },
    filterTypeButtonLabel: {
      fontSize: typography.sizes.sm,
      color: c.textDark,
      fontWeight: '500' as const,
    },
    map: { flex: 1 },
    noMapContainer: {
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
    },
    bottomOverlay: {
      position: 'absolute' as const,
      bottom: 0,
      left: 0,
      right: 0,
      flexDirection: 'column-reverse' as const,
      paddingHorizontal: spacing.md,
      gap: spacing.sm,
      alignItems: 'flex-end' as const,
    },
    mapControlsRow: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      justifyContent: 'space-between' as const,
      width: '100%' as const,
      gap: spacing.sm,
    },
    mapControls: {
      flexDirection: 'row' as const,
      gap: spacing.sm,
    },
    controlButton: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: c.surface,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      ...shadows.md,
    },
    controlButtonDisabled: { opacity: 0.7 },
    reservationCard: {
      width: '100%',
      padding: spacing.md,
    },
    reservationCardHeader: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: spacing.sm,
      marginBottom: spacing.md,
    },
    reservationCardTitle: {
      fontSize: typography.sizes.md,
      fontWeight: '600' as const,
      color: c.textDark,
    },
    reservationCardStats: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      justifyContent: 'space-around' as const,
      paddingVertical: spacing.sm,
    },
    reservationStat: {
      alignItems: 'center' as const,
      gap: spacing.xs,
    },
    reservationStatValue: {
      fontSize: typography.sizes.xl,
      fontWeight: '600' as const,
      color: c.textDark,
    },
    reservationStatLabel: {
      fontSize: typography.sizes.xs,
      color: c.textLight,
    },
    reservationStatDivider: {
      width: 1,
      height: 32,
      backgroundColor: c.border,
    },
    reservationCardHint: {
      fontSize: typography.sizes.sm,
      color: c.textLight,
      marginTop: spacing.xs,
    },
    bikeBadge: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      backgroundColor: c.surface,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
      borderRadius: borderRadius.full,
      gap: spacing.xs,
      ...shadows.sm,
    },
    bikeBadgePlaceholder: {
      width: 1,
      minWidth: 1,
    },
    bikeBadgeText: {
      fontSize: typography.sizes.sm,
      color: c.text,
      fontWeight: '500' as const,
    },
    markerContainer: {
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      borderWidth: 2,
      borderColor: c.surface,
      ...shadows.sm,
    },
    modalOverlay: {
      flex: 1,
      justifyContent: 'flex-end' as const,
    },
    modalBackdrop: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: c.overlay,
      zIndex: 1,
    },
    bikeSheet: {
      backgroundColor: c.surface,
      borderTopLeftRadius: borderRadius.xl,
      borderTopRightRadius: borderRadius.xl,
      paddingBottom: spacing.xl,
      zIndex: 2,
      position: 'absolute' as const,
      bottom: 0,
      left: 0,
      right: 0,
    },
    sheetHandle: {
      width: 36,
      height: 4,
      backgroundColor: c.border,
      borderRadius: 2,
      alignSelf: 'center' as const,
      marginTop: spacing.sm,
      marginBottom: spacing.md,
    },
    sheetHeader: {
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      alignItems: 'flex-start' as const,
      paddingHorizontal: spacing.lg,
      paddingBottom: spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    bikeHeaderInfo: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: spacing.md,
    },
    bikeTypeIndicator: { width: 4, height: 40, borderRadius: 2 },
    bikeSheetCode: {
      fontSize: typography.sizes.xl,
      fontWeight: '600' as const,
      color: c.textDark,
    },
    bikeSheetType: {
      fontSize: typography.sizes.sm,
      color: c.textLight,
      textTransform: 'capitalize' as const,
    },
    sheetContent: { padding: spacing.lg, paddingTop: 0 },
    bikeStats: {
      flexDirection: 'row' as const,
      justifyContent: 'space-around' as const,
      alignItems: 'center' as const,
      paddingVertical: spacing.xl,
    },
    bikeStat: {
      alignItems: 'center' as const,
      gap: spacing.xs,
    },
    bikeStatValue: {
      fontSize: typography.sizes.xl,
      fontWeight: '600' as const,
      color: c.textDark,
    },
    bikeStatLabel: {
      fontSize: typography.sizes.sm,
      color: c.textLight,
    },
    bikeStatDivider: {
      width: 1,
      height: 40,
      backgroundColor: c.border,
    },
    statusDot: {
      width: 12,
      height: 12,
      borderRadius: 6,
      marginBottom: spacing.xs,
    },
    rideButtonsRow: {
      flexDirection: 'row' as const,
      gap: spacing.md,
      marginTop: spacing.sm,
    },
    rideButton: { flex: 1,
      width: 'auto',
    },
    rideButtonCancelReservation: { 
      flex: 1,
      width: 'auto',
    },
    bikeMarkerContainer: {
      width: 40,
      height: 40,
      borderRadius: 20,
      borderWidth: 3,
      borderColor: c.surface,
    },
    offlineOverlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
      zIndex: 1000,
    },
    offlineMessage: {
      backgroundColor: c.surface,
      borderRadius: borderRadius.lg,
      padding: spacing.xl,
      margin: spacing.lg,
      maxWidth: '80%',
      alignItems: 'center' as const,
    },
    offlineTitle: {
      fontSize: typography.sizes.xl,
      fontWeight: '600' as const,
      color: c.textDark,
      marginBottom: spacing.md,
    },
    offlineText: {
      fontSize: typography.sizes.md,
      color: c.textLight,
      textAlign: 'center' as const,
      lineHeight: 22,
    },
  };
}
