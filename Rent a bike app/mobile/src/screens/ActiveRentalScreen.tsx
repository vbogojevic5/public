import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useRentalStore } from '../store/rentalStore';

export default function ActiveRentalScreen() {
  const navigation = useNavigation();
  const { activeRental, checkActiveRental } = useRentalStore();
  const [elapsedTime, setElapsedTime] = useState(0);

  useEffect(() => {
    if (!activeRental) {
      navigation.goBack();
      return;
    }

    // Update elapsed time every second
    const interval = setInterval(() => {
      const start = new Date(activeRental.startTime).getTime();
      const now = Date.now();
      setElapsedTime(Math.floor((now - start) / 1000));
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
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const calculatePrice = () => {
    if (!activeRental) return '0.00';
    const hours = elapsedTime / 3600;
    const pricePerHour = parseFloat(activeRental.bike.pricePerHour);
    return (hours * pricePerHour).toFixed(2);
  };

  const handleEndRental = () => {
    Alert.alert(
      'End Rental',
      'Are you sure you want to end this rental?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'End Rental',
          style: 'destructive',
          onPress: () => Alert.alert('End Rental', 'End rental feature coming soon!'),
        },
      ]
    );
  };

  if (!activeRental) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#007bff" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Active Rental</Text>

      <View style={styles.infoCard}>
        <Text style={styles.label}>Bike</Text>
        <Text style={styles.value}>{activeRental.bike.bikeCode} - {activeRental.bike.type}</Text>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.label}>Elapsed Time</Text>
        <Text style={styles.timeValue}>{formatTime(elapsedTime)}</Text>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.label}>Current Price</Text>
        <Text style={styles.priceValue}>${calculatePrice()}</Text>
      </View>

      <TouchableOpacity style={styles.endButton} onPress={handleEndRental}>
        <Text style={styles.endButtonText}>End Rental</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 30,
    textAlign: 'center',
  },
  infoCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 8,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  label: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  value: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  timeValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#007bff',
  },
  priceValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#28a745',
  },
  endButton: {
    backgroundColor: '#dc3545',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  endButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
});
