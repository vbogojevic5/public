import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  Modal,
  ScrollView,
  RefreshControl,
  Animated,
  PanResponder,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRentalStore } from '../store/rentalStore';
import { spacing, typography, borderRadius, shadows, type ColorPalette } from '../theme';
import { useTheme } from '../context/ThemeContext';
import { Card, Button, EmptyState } from '../components';
import {
  FilterIcon,
  XIcon,
  CalendarIcon,
  BikeIcon,
  CheckIcon,
  ChevronDownIcon,
  MapPinIcon,
} from '../components/Icons';
import api from '../services/api';
import { MapView, Polyline } from '../utils/maps';

interface Rental {
  id: string;
  startTime: string;
  endTime: string | null;
  totalPrice: string | null;
  status: string;
  distanceMeters?: number | null;
  bike: {
    bikeCode: string;
    type: string;
  };
}

interface FilterState {
  bikeType: string | null;
  status: string | null;
  dateRange: 'all' | 'week' | 'month' | '3months';
}

const BIKE_TYPES = [
  { value: null, label: 'All Types' },
  { value: 'CITY', label: 'City Bike' },
  { value: 'ELECTRIC', label: 'Electric Bike' },
  { value: 'MOUNTAIN', label: 'Mountain Bike' },
];

const STATUSES = [
  { value: null, label: 'All Statuses' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

const DATE_RANGES = [
  { value: 'all', label: 'All Time' },
  { value: 'week', label: 'Last 7 Days' },
  { value: 'month', label: 'Last 30 Days' },
  { value: '3months', label: 'Last 3 Months' },
];

const SWIPE_THRESHOLD = 80;
const { width: SCREEN_WIDTH } = Dimensions.get('window');

function SwipeableRentalRow({
  children,
  onDelete,
  deleteLabel,
  colors,
  styles,
}: {
  children: React.ReactNode;
  onDelete: () => void;
  deleteLabel: string;
  colors: { error: string; surface: string };
  styles: { swipeableContainer: object; swipeableDelete: object; swipeableDeleteText: object; swipeableFront: object };
}) {
  const translateX = useRef(new Animated.Value(0)).current;

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dx) > 5;
      },
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dx < 0) {
          translateX.setValue(Math.max(gestureState.dx, -SWIPE_THRESHOLD));
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dx < -SWIPE_THRESHOLD / 2) {
          Animated.spring(translateX, {
            toValue: -SWIPE_THRESHOLD,
            useNativeDriver: true,
            tension: 65,
            friction: 11,
          }).start();
        } else {
          Animated.spring(translateX, {
            toValue: 0,
            useNativeDriver: true,
            tension: 65,
            friction: 11,
          }).start();
        }
      },
    })
  ).current;

  const handleDelete = () => {
    Animated.timing(translateX, {
      toValue: -SCREEN_WIDTH,
      duration: 200,
      useNativeDriver: true,
    }).start(() => onDelete());
  };

  return (
    <View style={styles.swipeableContainer}>
      <TouchableOpacity
        style={[styles.swipeableDelete, { backgroundColor: colors.error }]}
        onPress={handleDelete}
        activeOpacity={1}
      >
        <Text style={styles.swipeableDeleteText}>{deleteLabel}</Text>
      </TouchableOpacity>
      <Animated.View
        style={[styles.swipeableFront, { transform: [{ translateX }] }]}
        {...panResponder.panHandlers}
      >
        {children}
      </Animated.View>
    </View>
  );
}

export default function RentalHistoryScreen() {
  const [rentals, setRentals] = useState<Rental[]>([]);
  const [filteredRentals, setFilteredRentals] = useState<Rental[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [filters, setFilters] = useState<FilterState>({
    bikeType: null,
    status: null,
    dateRange: 'all',
  });
  const [tempFilters, setTempFilters] = useState<FilterState>(filters);
  const [routeModalRental, setRouteModalRental] = useState<Rental | null>(null);
  const [routeModalPoints, setRouteModalPoints] = useState<{ latitude: number; longitude: number }[]>([]);
  const [routeModalLoading, setRouteModalLoading] = useState(false);

  const { colors } = useTheme();
  const styles = useMemo(() => StyleSheet.create(createRentalHistoryStyles(colors)), [colors]);
  const { getRentalHistory } = useRentalStore();

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [rentals, filters]);

  const loadHistory = async () => {
    try {
      const data = await getRentalHistory();
      setRentals(data);
    } catch (error) {
      console.error('Failed to load history:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadHistory();
  }, []);

  const applyFilters = () => {
    let filtered = [...rentals];

    
    if (filters.bikeType) {
      const typeUpper = filters.bikeType.toUpperCase();
      filtered = filtered.filter((r) => (r.bike.type || '').toUpperCase() === typeUpper);
    }

    // Filter by status
    if (filters.status) {
      filtered = filtered.filter((r) => r.status === filters.status);
    }

    // Filter by date range (cutoff at start of day so "Last 7 Days" is inclusive)
    if (filters.dateRange !== 'all') {
      const now = new Date();
      let cutoffDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

      switch (filters.dateRange) {
        case 'week':
          cutoffDate.setDate(cutoffDate.getDate() - 7);
          break;
        case 'month':
          cutoffDate.setDate(cutoffDate.getDate() - 30);
          break;
        case '3months':
          cutoffDate.setDate(cutoffDate.getDate() - 90);
          break;
      }

      filtered = filtered.filter(
        (r) => new Date(r.startTime) >= cutoffDate
      );
    }

    setFilteredRentals(filtered);
  };

  const handleApplyFilters = () => {
    setFilters(tempFilters);
    setFilterModalVisible(false);
  };

  const handleResetFilters = () => {
    const resetFilters: FilterState = {
      bikeType: null,
      status: null,
      dateRange: 'all',
    };
    setTempFilters(resetFilters);
    setFilters(resetFilters);
    setFilterModalVisible(false);
  };

  const getActiveFilterCount = () => {
    let count = 0;
    if (filters.bikeType) count++;
    if (filters.status) count++;
    if (filters.dateRange !== 'all') count++;
    return count;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return `Today, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    } else if (date.toDateString() === yesterday.toDateString()) {
      return `Yesterday, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    }
    return date.toLocaleDateString([], { 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDuration = (start: string, end: string | null) => {
    if (!end) return 'In progress';
    const startTime = new Date(start).getTime();
    const endTime = new Date(end).getTime();
    const totalSeconds = Math.floor((endTime - startTime) / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${String(seconds).padStart(2, '0')}`;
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

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return { bg: colors.success + '20', text: colors.success };
      case 'CANCELLED':
        return { bg: colors.error + '20', text: colors.error };
      default:
        return { bg: colors.warning + '20', text: colors.warning };
    }
  };

  const openRouteModal = useCallback(async (item: Rental) => {
    setRouteModalRental(item);
    setRouteModalPoints([]);
    setRouteModalLoading(true);
    try {
      const res = await api.get(`/rentals/${item.id}/location-history`);
      const locations = res.data?.data?.locations ?? [];
      const points = locations.map((l: { latitude: string | number; longitude: string | number }) => ({
        latitude: Number(l.latitude),
        longitude: Number(l.longitude),
      }));
      setRouteModalPoints(points);
    } catch {
      setRouteModalPoints([]);
    } finally {
      setRouteModalLoading(false);
    }
  }, []);

  const handleHideRental = useCallback(async (item: Rental) => {
    try {
      await api.post(`/rentals/${item.id}/hide`);
      setRentals((prev) => prev.filter((r) => r.id !== item.id));
    } catch (e) {
      console.error('Failed to remove rental from history', e);
    }
  }, []);

  const renderRentalItem = ({ item }: { item: Rental }) => {
    const statusStyle = getStatusStyle(item.status);
    const bikeColor = getBikeTypeColor(item.bike.type);

    return (
      <SwipeableRentalRow
        onDelete={() => handleHideRental(item)}
        deleteLabel="Delete"
        colors={colors}
        styles={styles}
      >
      <Card style={styles.rentalCard} variant="outlined">
        <View style={styles.rentalHeader}>
          <View style={styles.bikeInfo}>
            <View style={[styles.bikeTypeIndicator, { backgroundColor: bikeColor }]} />
            <View>
              <Text style={styles.bikeCode}>{item.bike.bikeCode}</Text>
              <Text style={styles.bikeType}>{item.bike.type.toLowerCase()}</Text>
            </View>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
            <Text style={[styles.statusText, { color: statusStyle.text }]}>
              {item.status.toLowerCase()}
            </Text>
          </View>
        </View>

        <View style={styles.rentalDetails}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Date & Time</Text>
            <Text style={styles.detailValue}>
              {(() => {
                const d = new Date(item.startTime);
                const day = String(d.getDate()).padStart(2, '0');
                const month = String(d.getMonth() + 1).padStart(2, '0');
                const year = d.getFullYear();
                const hours = String(d.getHours()).padStart(2, '0');
                const minutes = String(d.getMinutes()).padStart(2, '0');
                return `${day}/${month}/${year}, ${hours}:${minutes}`;
              })()}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Duration</Text>
            <Text style={styles.detailValue}>
              {formatDuration(item.startTime, item.endTime)}
            </Text>
          </View>
          {item.distanceMeters != null && item.distanceMeters >= 0 && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Distance</Text>
              <Text style={styles.detailValue}>
                {item.distanceMeters < 1000
                  ? `${item.distanceMeters} m`
                  : `${(item.distanceMeters / 1000).toFixed(2)} km`}
              </Text>
            </View>
          )}
          {item.totalPrice && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Cost</Text>
              <Text style={styles.priceValue}>
                ${parseFloat(item.totalPrice).toFixed(2)}
              </Text>
            </View>
          )}
          <TouchableOpacity
            style={styles.viewRouteButton}
            onPress={() => openRouteModal(item)}
          >
            <MapPinIcon size={18} color={colors.primary} />
            <Text style={styles.viewRouteButtonText}>View route</Text>
          </TouchableOpacity>
        </View>
      </Card>
      </SwipeableRentalRow>
    );
  };

  const FilterChip: React.FC<{
    label: string;
    selected: boolean;
    onPress: () => void;
  }> = ({ label, selected, onPress }) => (
    <TouchableOpacity
      style={[styles.filterChip, selected && styles.filterChipSelected]}
      onPress={onPress}
    >
      <Text style={[styles.filterChipText, selected && styles.filterChipTextSelected]}>
        {label}
      </Text>
      {selected && <CheckIcon size={16} color={colors.surface} />}
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView edges={[]} style={styles.container}>
      {}
      <View style={styles.filterBar}>
        <Text style={styles.resultsText}>
            {filteredRentals.length} ride{filteredRentals.length !== 1 ? 's' : ''}
          </Text>

        <TouchableOpacity
          style={styles.filterButton}
          onPress={() => {
            setTempFilters(filters);
            setFilterModalVisible(true);
          }}
        >
          <FilterIcon size={20} color={colors.text} />
          <Text style={styles.filterButtonText}>Filters</Text>
          {getActiveFilterCount() > 0 && (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{getActiveFilterCount()}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Rental List */}
      {filteredRentals.length === 0 ? (
        <EmptyState
          type="history"
          title="No rides yet"
          message={
            rentals.length === 0
              ? "Start your first ride by scanning a bike's QR code"
              : "No rides match your current filters"
          }
          actionLabel={rentals.length > 0 ? "Clear Filters" : undefined}
          onAction={rentals.length > 0 ? handleResetFilters : undefined}
        />
      ) : (
        <FlatList
          data={filteredRentals}
          keyExtractor={(item) => item.id}
          renderItem={renderRentalItem}
          style={styles.list}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
        />
      )}

      {}
      <Modal
        visible={filterModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setFilterModalVisible(false)}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Filter Rides</Text>
            <TouchableOpacity onPress={() => setFilterModalVisible(false)}>
              <XIcon size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            {}
            <View style={styles.filterSection}>
              <View style={styles.filterSectionHeader}>
                <CalendarIcon size={20} color={colors.text} />
                <Text style={styles.filterSectionTitle}>Time Period</Text>
              </View>
              <View style={styles.filterChips}>
                {DATE_RANGES.map((range) => (
                  <FilterChip
                    key={range.value}
                    label={range.label}
                    selected={tempFilters.dateRange === range.value}
                    onPress={() => setTempFilters({ ...tempFilters, dateRange: range.value as FilterState['dateRange'] })}
                  />
                ))}
              </View>
            </View>

            {}
            <View style={styles.filterSection}>
              <View style={styles.filterSectionHeader}>
                <BikeIcon size={20} color={colors.text} />
                <Text style={styles.filterSectionTitle}>Bike Type</Text>
              </View>
              <View style={styles.filterChips}>
                {BIKE_TYPES.map((type) => (
                  <FilterChip
                    key={type.value || 'all'}
                    label={type.label}
                    selected={tempFilters.bikeType === type.value}
                    onPress={() => setTempFilters({ ...tempFilters, bikeType: type.value })}
                  />
                ))}
              </View>
            </View>

            {}
            <View style={styles.filterSection}>
              <View style={styles.filterSectionHeader}>
                <CheckIcon size={20} color={colors.text} />
                <Text style={styles.filterSectionTitle}>Status</Text>
              </View>
              <View style={styles.filterChips}>
                {STATUSES.map((status) => (
                  <FilterChip
                    key={status.value || 'all'}
                    label={status.label}
                    selected={tempFilters.status === status.value}
                    onPress={() => setTempFilters({ ...tempFilters, status: status.value })}
                  />
                ))}
              </View>
            </View>
          </ScrollView>

          <View style={styles.modalFooter}>
            <Button
              title="Reset"
              onPress={handleResetFilters}
              variant="ghost"
              fullWidth={false}
              style={styles.resetButton}
            />
            <Button
              title="Apply Filters"
              onPress={handleApplyFilters}
              fullWidth={false}
              style={styles.applyButton}
            />
          </View>
        </SafeAreaView>
      </Modal>

      {}
      <Modal
        visible={routeModalRental !== null}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setRouteModalRental(null)}
      >
        <SafeAreaView style={styles.routeModalContainer} edges={['top']}>
          <View style={styles.routeModalHeader}>
            <Text style={styles.routeModalTitle}>
              Route {routeModalRental ? `· ${routeModalRental.bike.bikeCode}` : ''}
            </Text>
            <TouchableOpacity onPress={() => setRouteModalRental(null)}>
              <XIcon size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          {routeModalLoading ? (
            <View style={styles.routeModalPlaceholder}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={styles.routeModalPlaceholderText}>Loading route...</Text>
            </View>
          ) : routeModalPoints.length === 0 ? (
            <View style={styles.routeModalPlaceholder}>
              <MapPinIcon size={48} color={colors.textLight} />
              <Text style={styles.routeModalPlaceholderText}>No route data for this ride</Text>
            </View>
          ) : MapView ? (
            <View style={styles.routeMapContainer}>
              <MapView
                style={styles.routeMap}
                initialRegion={{
                  latitude: routeModalPoints[0].latitude,
                  longitude: routeModalPoints[0].longitude,
                  latitudeDelta: 0.01,
                  longitudeDelta: 0.01,
                }}
              >
                {Polyline && (
                  <Polyline
                    coordinates={routeModalPoints}
                    strokeColor={colors.primary}
                    strokeWidth={4}
                  />
                )}
              </MapView>
            </View>
          ) : (
            <View style={styles.routeModalPlaceholder}>
              <Text style={styles.routeModalPlaceholderText}>Map not available</Text>
            </View>
          )}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

function createRentalHistoryStyles(c: ColorPalette) {
  return {
    container: { flex: 1, backgroundColor: c.background },
    loadingContainer: {
      flex: 1,
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
      backgroundColor: c.background,
    },
    filterBar: {
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      alignItems: 'center' as const,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      backgroundColor: c.surface,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    filterButton: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: spacing.sm,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
      backgroundColor: c.surfaceAlt,
      borderRadius: borderRadius.sm,
    },
    filterButtonText: {
      fontSize: typography.sizes.md,
      color: c.text,
      fontWeight: '500' as const,
    },
    filterBadge: {
      backgroundColor: c.primary,
      width: 20,
      height: 20,
      borderRadius: 10,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
    },
    filterBadgeText: {
      color: c.surface,
      fontSize: typography.sizes.xs,
      fontWeight: '600' as const,
    },
    resultsText: { fontSize: typography.sizes.sm, color: c.textLight },
    list: { flex: 1 },
    listContent: { padding: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xl },
    swipeableContainer: {
      marginBottom: spacing.md,
      overflow: 'hidden' as const,
      borderRadius: borderRadius.md,
    },
    swipeableDelete: {
      position: 'absolute' as const,
      right: 0,
      top: 0,
      bottom: 0,
      width: SWIPE_THRESHOLD,
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
    },
    swipeableDeleteText: {
      color: c.surface,
      fontSize: typography.sizes.sm,
      fontWeight: '600' as const,
    },
    swipeableFront: {
      backgroundColor: c.surface,
      borderRadius: borderRadius.md,
    },
    rentalCard: { marginBottom: 0 },
    rentalHeader: {
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      alignItems: 'flex-start' as const,
      marginBottom: spacing.md,
    },
    bikeInfo: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: spacing.sm,
    },
    bikeTypeIndicator: { width: 4, height: 36, borderRadius: 2 },
    bikeCode: {
      fontSize: typography.sizes.lg,
      fontWeight: '600' as const,
      color: c.textDark,
    },
    bikeType: {
      fontSize: typography.sizes.sm,
      color: c.textLight,
      textTransform: 'capitalize' as const,
    },
    statusBadge: {
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xs,
      borderRadius: borderRadius.sm,
    },
    statusText: {
      fontSize: typography.sizes.xs,
      fontWeight: '600' as const,
      textTransform: 'capitalize' as const,
    },
    rentalDetails: { gap: spacing.sm },
    detailRow: {
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      alignItems: 'center' as const,
    },
    detailLabel: { fontSize: typography.sizes.sm, color: c.textLight },
    detailValue: {
      fontSize: typography.sizes.sm,
      color: c.text,
      fontWeight: '500' as const,
    },
    priceValue: {
      fontSize: typography.sizes.md,
      color: c.success,
      fontWeight: '600' as const,
    },
    modalContainer: { flex: 1, backgroundColor: c.background },
    modalHeader: {
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      alignItems: 'center' as const,
      padding: spacing.lg,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
      backgroundColor: c.surface,
    },
    modalTitle: {
      fontSize: typography.sizes.xl,
      fontWeight: '600' as const,
      color: c.textDark,
    },
    modalContent: { flex: 1, padding: spacing.lg },
    filterSection: { marginBottom: spacing.xl },
    filterSectionHeader: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: spacing.sm,
      marginBottom: spacing.md,
    },
    filterSectionTitle: {
      fontSize: typography.sizes.md,
      fontWeight: '600' as const,
      color: c.textDark,
    },
    filterChips: {
      flexDirection: 'row' as const,
      flexWrap: 'wrap' as const,
      gap: spacing.sm,
    },
    filterChip: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      gap: spacing.xs,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
      borderRadius: borderRadius.full,
      backgroundColor: c.surfaceAlt,
      borderWidth: 1,
      borderColor: c.border,
    },
    filterChipSelected: {
      backgroundColor: c.primary,
      borderColor: c.primary,
    },
    filterChipText: {
      fontSize: typography.sizes.sm,
      color: c.text,
      fontWeight: '500' as const,
    },
    filterChipTextSelected: { color: c.surface },
    modalFooter: {
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      padding: spacing.lg,
      borderTopWidth: 1,
      borderTopColor: c.border,
      backgroundColor: c.surface,
      gap: spacing.md,
    },
    resetButton: { flex: 1 },
    applyButton: { flex: 2 },
    viewRouteButton: {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      gap: spacing.xs,
      marginTop: spacing.sm,
      paddingVertical: spacing.sm,
    },
    viewRouteButtonText: {
      fontSize: typography.sizes.sm,
      color: c.primary,
      fontWeight: '600' as const,
    },
    routeModalContainer: { flex: 1, backgroundColor: c.background },
    routeModalHeader: {
      flexDirection: 'row' as const,
      justifyContent: 'space-between' as const,
      alignItems: 'center' as const,
      padding: spacing.lg,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
      backgroundColor: c.surface,
    },
    routeModalTitle: {
      fontSize: typography.sizes.lg,
      fontWeight: '600' as const,
      color: c.textDark,
    },
    routeModalPlaceholder: {
      flex: 1,
      justifyContent: 'center' as const,
      alignItems: 'center' as const,
      gap: spacing.md,
    },
    routeModalPlaceholderText: {
      fontSize: typography.sizes.md,
      color: c.textLight,
    },
    routeMapContainer: { flex: 1 },
    routeMap: { flex: 1, width: '100%' },
  };
}
