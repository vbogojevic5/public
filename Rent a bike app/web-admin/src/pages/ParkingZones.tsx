import { useState, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import Icon from '../components/Icon';
import LocationPicker from '../components/LocationPicker';
import './ParkingZones.css';

const DEFAULT_MAP_CENTER: [number, number] = [43.85, 18.35];

interface ParkingZone {
  id: string;
  name: string;
  latitude: number | string | { toNumber?: () => number };
  longitude: number | string | { toNumber?: () => number };
  radius: number;
  description?: string;
}

function ParkingZones() {
  const queryClient = useQueryClient();
  const [searchInput, setSearchInput] = useState('');
  const [radiusFilter, setRadiusFilter] = useState<'equal' | 'higher' | 'lower'>('equal');
  const [radiusValue, setRadiusValue] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingZone, setEditingZone] = useState<ParkingZone | null>(null);
  const [pickerLat, setPickerLat] = useState<number | null>(null);
  const [pickerLng, setPickerLng] = useState<number | null>(null);

  useEffect(() => {
    if (editingZone) {
      setPickerLat(Number(editingZone.latitude));
      setPickerLng(Number(editingZone.longitude));
    } else if (showAddModal) {
      setPickerLat(DEFAULT_MAP_CENTER[0]);
      setPickerLng(DEFAULT_MAP_CENTER[1]);
    }
  }, [showAddModal, editingZone]);

  const { data: zonesData, isLoading, error } = useQuery({
    queryKey: ['parkingZones'],
    queryFn: async () => {
      const response = await api.get('/parking-zones');
      return response.data.data || [];
    },
  });

  const zones = useMemo(() => {
    const data = zonesData ?? [];
    let filtered = data;

    if (searchInput.trim()) {
      const searchLower = searchInput.toLowerCase();
      filtered = filtered.filter((zone: ParkingZone) =>
        zone.name.toLowerCase().includes(searchLower) ||
        (zone.description && zone.description.toLowerCase().includes(searchLower))
      );
    }

    if (radiusValue.trim()) {
      const r = parseInt(radiusValue, 10);
      if (!isNaN(r) && r >= 0) {
        filtered = filtered.filter((zone: ParkingZone) => {
          if (radiusFilter === 'equal') return zone.radius === r;
          if (radiusFilter === 'higher') return zone.radius > r;
          return zone.radius < r;
        });
      }
    }

    return filtered;
  }, [zonesData, searchInput, radiusFilter, radiusValue]);

  const createMutation = useMutation({
    mutationFn: async (zoneData: any) => {
      const response = await api.post('/parking-zones', zoneData);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parkingZones'] });
      setShowAddModal(false);
      alert('Parking zone created successfully!');
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to create parking zone');
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await api.put(`/parking-zones/${id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parkingZones'] });
      setEditingZone(null);
      alert('Parking zone updated successfully!');
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to update parking zone');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await api.delete(`/parking-zones/${id}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['parkingZones'] });
      alert('Parking zone deleted successfully!');
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to delete parking zone');
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pickerLat == null || pickerLng == null) {
      alert('Please click on the map to set the parking zone location.');
      return;
    }
    const formData = new FormData(e.currentTarget);
    const zoneData = {
      name: formData.get('name'),
      latitude: pickerLat,
      longitude: pickerLng,
      radius: parseInt(formData.get('radius') as string),
      description: formData.get('description') || undefined,
    };

    if (editingZone) {
      updateMutation.mutate({ id: editingZone.id, data: zoneData });
    } else {
      createMutation.mutate(zoneData);
    }
  };

  const handleDelete = (zone: ParkingZone) => {
    if (confirm(`Are you sure you want to delete "${zone.name}"? This action cannot be undone.`)) {
      deleteMutation.mutate(zone.id);
    }
  };

  if (isLoading) {
    return (
      <div className="page-loading">
        <div className="spinner"></div>
        <p>Loading parking zones...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-error">
        <p>Failed to load parking zones. Please try again.</p>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Parking Zones</h1>
        </div>
        <button
          className="btn-primary"
          onClick={() => {
            setEditingZone(null);
            setShowAddModal(true);
          }}
        >
          + Add New Zone
        </button>
      </div>

      <div className="filters-section">
        <div className="filter-group">
          <label>Search</label>
          <input
            type="text"
            placeholder="Search by name or description..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="filter-input"
          />
        </div>
        <div className="filter-group">
          <label>Radius filter</label>
          <select
            value={radiusFilter}
            onChange={(e) => setRadiusFilter(e.target.value as 'equal' | 'higher' | 'lower')}
            className="filter-select"
          >
            <option value="equal">Equal</option>
            <option value="higher">Higher than</option>
            <option value="lower">Lower than</option>
          </select>
        </div>
        <div className="filter-group">
          <label>Radius (m)</label>
          <input
            type="number"
            min="0"
            placeholder="e.g. 50"
            value={radiusValue}
            onChange={(e) => setRadiusValue(e.target.value)}
            className="filter-input"
          />
        </div>
        <button
          className="btn-secondary"
          onClick={() => {
            setSearchInput('');
            setRadiusFilter('equal');
            setRadiusValue('');
          }}
        >
          Clear Filters
        </button>
      </div>

      <div className="zones-table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Location</th>
              <th>Radius</th>
              <th>Description</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {zones && zones.length > 0 ? (
              zones.map((zone: ParkingZone) => (
                <tr key={zone.id}>
                  <td className="zone-name">{zone.name}</td>
                  <td>
                    <span className="location-coords">
                      {Number(zone.latitude).toFixed(6)}, {Number(zone.longitude).toFixed(6)}
                    </span>
                  </td>
                  <td>{zone.radius}m</td>
                  <td className="description-cell">
                    {zone.description || '-'}
                  </td>
                  <td>
                    <div className="action-buttons">
                      <button
                        className="btn-icon"
                        onClick={() => setEditingZone(zone)}
                        title="Edit"
                      >
                        <Icon name="edit" size={18} />
                      </button>
                      <button
                        className="btn-icon btn-delete"
                        onClick={() => handleDelete(zone)}
                        title="Delete"
                      >
                        <Icon name="delete" size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="empty-state">
                  No parking zones found. Create your first zone!
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Modal */}
      {(showAddModal || editingZone) && (
        <div className="modal-overlay" onClick={() => {
          setShowAddModal(false);
          setEditingZone(null);
        }}>
          <div className="modal-content modal-content-with-map" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingZone ? 'Edit Parking Zone' : 'Add New Parking Zone'}</h2>
              <button
                className="modal-close"
                onClick={() => {
                  setShowAddModal(false);
                  setEditingZone(null);
                }}
              >
                <Icon name="close" size={20} />
              </button>
            </div>
            <div className="details">
              <form onSubmit={handleSubmit} className="zone-form">
                <div className="form-group">
                  <label htmlFor="name">Zone Name *</label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    required
                    defaultValue={editingZone?.name}
                    placeholder="e.g., Central Park Zone"
                  />
                </div>
                <div className="form-group">
                  <label>Location *</label>
                  <LocationPicker
                    latitude={pickerLat}
                    longitude={pickerLng}
                    onChange={(lat, lng) => {
                      setPickerLat(lat);
                      setPickerLng(lng);
                    }}
                    defaultCenter={DEFAULT_MAP_CENTER}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="radius">Radius (meters) *</label>
                  <input
                    id="radius"
                    name="radius"
                    type="number"
                    min="1"
                    required
                    defaultValue={editingZone?.radius}
                    placeholder="e.g., 50"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="description">Description</label>
                  <textarea
                    id="description"
                    name="description"
                    rows={3}
                    defaultValue={editingZone?.description}
                    placeholder="Optional description of the parking zone"
                  />
                </div>
                <div className="form-actions">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setShowAddModal(false);
                      setEditingZone(null);
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={createMutation.isPending || updateMutation.isPending}
                  >
                    {createMutation.isPending || updateMutation.isPending
                      ? 'Saving...'
                      : editingZone
                      ? 'Update Zone'
                      : 'Create Zone'}
                    </button>
                  </div>
                </form>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default ParkingZones;
