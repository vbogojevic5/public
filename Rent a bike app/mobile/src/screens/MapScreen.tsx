import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ActivityIndicator,
  Alert,
  TouchableOpacity,
  Text,
} from 'react-native';
import * as Location from 'expo-location';
import { useNavigation } from '@react-navigation/native';
import api from '../services/api';
import { useRentalStore } from '../store/rentalStore';

// Conditionally import MapView (may not work on all platforms)
let MapView: any = null;
let Marker: any = null;
try {
  const maps = require('react-native-maps');
  MapView = maps.default || maps.MapView;
  Marker = maps.Marker;
} catch (e) {
  console.warn('react-native-maps not available');
}

interface Bike {
  id: string;
  bikeCode: string;
  type: string;
  pricePerHour: string;
  status: string;
  currentLatitude: number | null;
  currentLongitude: number | null;
  distance?: number;
}

export default function MapScreen() {
  const [bikes, setBikes] = useState<Bike[]>([]);
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const navigation = useNavigation();
  const { activeRental, checkActiveRental } = useRentalStore();

  useEffect(() => {
    requestLocationPermission();
    checkActiveRental();
  }, []);

  useEffect(() => {
    if (userLocation) {
      loadNearbyBikes();
    }
  }, [userLocation]);

  // Redirect to active rental if exists
  useEffect(() => {
    if (activeRental) {
      navigation.navigate('ActiveRental' as never);
    }
  }, [activeRental]);

  const requestLocationPermission = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'Location permission is required to find nearby bikes'
        );
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      setUserLocation({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to get location');
    } finally {
      setLoading(false);
    }
  };

  const loadNearbyBikes = async () => {
    if (!userLocation) return;

    try {
      const response = await api.get('/bikes/nearby', {
        params: {
          latitude: userLocation.latitude,
          longitude: userLocation.longitude,
          radius: 5000, // 5km
        },
      });
      setBikes(response.data.data);
    } catch (error) {
      Alert.alert('Error', 'Failed to load bikes');
    }
  };

  const handleBikePress = (bike: Bike) => {
    if (bike.status !== 'AVAILABLE') {
      Alert.alert('Bike Unavailable', 'This bike is not available for rental');
      return;
    }
    // TODO: Navigate to QR scanner when implemented
    Alert.alert('Bike Selected', `Bike ${bike.bikeCode} - ${bike.type}\nPrice: $${bike.pricePerHour}/hr\n\nQR Scanner coming soon!`);
  };

  if (loading || !userLocation) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007bff" />
        <Text style={styles.loadingText}>Loading map...</Text>
      </View>
    );
  }

  if (!MapView) {
    return (
      <View style={styles.container}>
        <View style={styles.map}>
          <Text style={styles.noMapText}>Map not available</Text>
          <Text style={styles.noMapSubtext}>Please use Android emulator or physical device</Text>
          <TouchableOpacity
            style={styles.refreshButton}
            onPress={loadNearbyBikes}
          >
            <Text style={styles.refreshButtonText}>Load Bikes</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        initialRegion={{
          latitude: userLocation.latitude,
          longitude: userLocation.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
        showsUserLocation
        showsMyLocationButton
      >
        {bikes.map((bike) => {
          if (!bike.currentLatitude || !bike.currentLongitude) return null;
          return (
            <Marker
              key={bike.id}
              coordinate={{
                latitude: bike.currentLatitude,
                longitude: bike.currentLongitude,
              }}
              title={bike.bikeCode}
              description={`${bike.type} - $${bike.pricePerHour}/hr`}
              onPress={() => handleBikePress(bike)}
            />
          );
        })}
      </MapView>

      <TouchableOpacity
        style={styles.refreshButton}
        onPress={loadNearbyBikes}
      >
        <Text style={styles.refreshButtonText}>Refresh</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
  },
  refreshButton: {
    position: 'absolute',
    bottom: 20,
    alignSelf: 'center',
    backgroundColor: '#007bff',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  refreshButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  noMapText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  noMapSubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
});
