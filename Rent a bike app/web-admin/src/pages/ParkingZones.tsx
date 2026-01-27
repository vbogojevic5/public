import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import './ParkingZones.css';

interface ParkingZone {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radius: number;
  description?: string;
}

function ParkingZones() {
  const queryClient = useQueryClient();
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingZone, setEditingZone] = useState<ParkingZone | null>(null);
  const [selectedZone, setSelectedZone] = useState<ParkingZone | null>(null);

  const { data: zones, isLoading, error } = useQuery({
    queryKey: ['parkingZones'],
    queryFn: async () => {
      const response = await api.get('/parking-zones');
      return response.data.data || [];
    },
  });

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
    const formData = new FormData(e.currentTarget);
    const zoneData = {
      name: formData.get('name'),
      latitude: parseFloat(formData.get('latitude') as string),
      longitude: parseFloat(formData.get('longitude') as string),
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
          <p className="page-subtitle">Manage parking zones for bike returns</p>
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
                      {zone.latitude.toFixed(6)}, {zone.longitude.toFixed(6)}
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
                        ✏️
                      </button>
                      <button
                        className="btn-icon"
                        onClick={() => setSelectedZone(zone)}
                        title="View Details"
                      >
                        👁️
                      </button>
                      <button
                        className="btn-icon btn-delete"
                        onClick={() => handleDelete(zone)}
                        title="Delete"
                      >
                        🗑️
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
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingZone ? 'Edit Parking Zone' : 'Add New Parking Zone'}</h2>
              <button
                className="modal-close"
                onClick={() => {
                  setShowAddModal(false);
                  setEditingZone(null);
                }}
              >
                ✕
              </button>
            </div>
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
                <label htmlFor="latitude">Latitude *</label>
                <input
                  id="latitude"
                  name="latitude"
                  type="number"
                  step="any"
                  required
                  defaultValue={editingZone?.latitude}
                  placeholder="e.g., 40.7128"
                />
              </div>
              <div className="form-group">
                <label htmlFor="longitude">Longitude *</label>
                <input
                  id="longitude"
                  name="longitude"
                  type="number"
                  step="any"
                  required
                  defaultValue={editingZone?.longitude}
                  placeholder="e.g., -74.0060"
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
      )}

      {/* Details Modal */}
      {selectedZone && (
        <div className="modal-overlay" onClick={() => setSelectedZone(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Parking Zone Details</h2>
              <button className="modal-close" onClick={() => setSelectedZone(null)}>
                ✕
              </button>
            </div>
            <div className="zone-details">
              <div className="detail-row">
                <span className="detail-label">Name:</span>
                <span className="detail-value">{selectedZone.name}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Latitude:</span>
                <span className="detail-value">{selectedZone.latitude.toFixed(6)}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Longitude:</span>
                <span className="detail-value">{selectedZone.longitude.toFixed(6)}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Radius:</span>
                <span className="detail-value">{selectedZone.radius} meters</span>
              </div>
              {selectedZone.description && (
                <div className="detail-row">
                  <span className="detail-label">Description:</span>
                  <span className="detail-value">{selectedZone.description}</span>
                </div>
              )}
            </div>
            <div className="modal-actions">
              <button
                className="btn-primary"
                onClick={() => {
                  setEditingZone(selectedZone);
                  setSelectedZone(null);
                }}
              >
                Edit Zone
              </button>
              <button className="btn-secondary" onClick={() => setSelectedZone(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ParkingZones;
