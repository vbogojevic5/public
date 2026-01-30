import React, { useEffect, useState, useCallback, useMemo } from 'react';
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
} from '../components/Icons';

interface Rental {
  id: string;
  startTime: string;
  endTime: string | null;
  totalPrice: string | null;
  status: string;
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

    // Filter by bike type
    if (filters.bikeType) {
      filtered = filtered.filter((r) => r.bike.type === filters.bikeType);
    }

    // Filter by status
    if (filters.status) {
      filtered = filtered.filter((r) => r.status === filters.status);
    }

    // Filter by date range
    if (filters.dateRange !== 'all') {
      const now = new Date();
      let cutoffDate = new Date();

      switch (filters.dateRange) {
        case 'week':
          cutoffDate.setDate(now.getDate() - 7);
          break;
        case 'month':
          cutoffDate.setDate(now.getDate() - 30);
          break;
        case '3months':
          cutoffDate.setDate(now.getDate() - 90);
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
    const minutes = Math.floor((endTime - startTime) / 60000);
    
    if (minutes < 60) {
      return `${minutes} min`;
    }
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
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

  const renderRentalItem = ({ item }: { item: Rental }) => {
    const statusStyle = getStatusStyle(item.status);
    const bikeColor = getBikeTypeColor(item.bike.type);

    return (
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
            <Text style={styles.detailLabel}>Started</Text>
            <Text style={styles.detailValue}>{formatDate(item.startTime)}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Duration</Text>
            <Text style={styles.detailValue}>
              {formatDuration(item.startTime, item.endTime)}
            </Text>
          </View>
          {item.totalPrice && (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Total</Text>
              <Text style={styles.priceValue}>
                ${parseFloat(item.totalPrice).toFixed(2)}
              </Text>
            </View>
          )}
        </View>
      </Card>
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
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {/* Filter Bar */}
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

      {/* Filter Modal */}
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
            {/* Date Range */}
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

            {/* Bike Type */}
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

            {/* Status */}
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
    listContent: { padding: spacing.lg, paddingTop: spacing.md },
    rentalCard: { marginBottom: spacing.md },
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
  };
}
