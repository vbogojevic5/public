import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { formatPrice } from '../utils';
import Icon from '../components/Icon';
import './Bikes.css';

interface Bike {
  id: string;
  bikeCode: string;
  type: string;
  pricePerHour: string;
  startingPrice?: string;
  status: string;
  currentLatitude: number | null;
  currentLongitude: number | null;
  qrCodeUrl?: string;
}

function Bikes() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [filters, setFilters] = useState({
    type: '',
    status: '',
    search: '',
  });
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingBike, setEditingBike] = useState<Bike | null>(null);
  const [qrBike, setQrBike] = useState<Bike | null>(null);
  const [qrImageUrl, setQrImageUrl] = useState<string | null>(null);

  const { data: bikes, isLoading, error } = useQuery({
    queryKey: ['bikes', filters],
    queryFn: async () => {
      const params: any = {};
      if (filters.type) params.type = filters.type;
      if (filters.status) params.status = filters.status;
      
      const response = await api.get('/bikes', { params });
      let data = response.data.data || [];
      
      // Client-side search filter
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        data = data.filter((bike: Bike) =>
          bike.bikeCode.toLowerCase().includes(searchLower) ||
          bike.type.toLowerCase().includes(searchLower)
        );
      }
      
      return data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async (bikeData: any) => {
      const response = await api.post('/bikes', bikeData);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bikes'] });
      setShowAddModal(false);
      alert('Bike created successfully!');
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to create bike');
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await api.put(`/bikes/${id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bikes'] });
      setEditingBike(null);
      alert('Bike updated successfully!');
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to update bike');
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const response = await api.patch(`/bikes/${id}/status`, { status });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bikes'] });
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to update status');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/bikes/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bikes'] });
      queryClient.invalidateQueries({ queryKey: ['bikesMap'] });
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to delete bike');
    },
  });

  const handleStatusChange = (bikeId: string, newStatus: string) => {
    if (confirm('Are you sure you want to change the bike status?')) {
      statusMutation.mutate({ id: bikeId, status: newStatus });
    }
  };

  const handleDelete = (bike: Bike) => {
    if (confirm(`Are you sure you want to delete bike "${bike.bikeCode}"? This cannot be undone.`)) {
      deleteMutation.mutate(bike.id);
    }
  };

  const handleViewOnMap = (bike: Bike) => {
    if (bike.currentLatitude != null && bike.currentLongitude != null) {
      navigate(`/map?bikeId=${bike.id}`);
    } else {
      alert('This bike has no location set.');
    }
  };

  // Load QR image when modal opens; revoke object URL on close
  const qrObjectUrlRef = useRef<string | null>(null);
  useEffect(() => {
    if (!qrBike?.id) {
      if (qrObjectUrlRef.current) {
        URL.revokeObjectURL(qrObjectUrlRef.current);
        qrObjectUrlRef.current = null;
      }
      setQrImageUrl(null);
      return;
    }
    setQrImageUrl(null);
    api
      .get(`/bikes/${qrBike.id}/qrcode`, { responseType: 'blob' })
      .then((res) => {
        if (qrObjectUrlRef.current) URL.revokeObjectURL(qrObjectUrlRef.current);
        const url = URL.createObjectURL(res.data);
        qrObjectUrlRef.current = url;
        setQrImageUrl(url);
      })
      .catch(() => setQrImageUrl(null));
    return () => {
      if (qrObjectUrlRef.current) {
        URL.revokeObjectURL(qrObjectUrlRef.current);
        qrObjectUrlRef.current = null;
      }
    };
  }, [qrBike?.id]);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    // Parse pricePerHour as number
    const pricePerHour = formData.get('pricePerHour');
    const pricePerHourNum = pricePerHour ? parseFloat(pricePerHour as string) : 0;
    
    // Parse startingPrice as number
    const startingPrice = formData.get('startingPrice');
    const startingPriceNum = startingPrice ? parseFloat(startingPrice as string) : 0;
    
    // Parse location coordinates
    const latitude = formData.get('latitude');
    const longitude = formData.get('longitude');
    
    const bikeData: any = {
      bikeCode: formData.get('bikeCode'),
      type: formData.get('type'),
      pricePerHour: pricePerHourNum,
      startingPrice: startingPriceNum,
      status: formData.get('status') || 'AVAILABLE',
    };
    
    // Add location if provided
    if (latitude && longitude) {
      bikeData.currentLatitude = parseFloat(latitude as string);
      bikeData.currentLongitude = parseFloat(longitude as string);
    }

    if (editingBike) {
      updateMutation.mutate({ id: editingBike.id, data: bikeData });
    } else {
      createMutation.mutate(bikeData);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'AVAILABLE':
        return 'status-available';
      case 'RENTED':
        return 'status-rented';
      case 'MAINTENANCE':
        return 'status-maintenance';
      case 'OUT_OF_SERVICE':
        return 'status-out-of-service';
      default:
        return '';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'CITY':
        return 'City';
      case 'ELECTRIC':
        return 'Electric';
      case 'MOUNTAIN':
        return 'Mountain';
      default:
        return type;
    }
  };

  if (isLoading) {
    return (
      <div className="page-loading">
        <div className="spinner"></div>
        <p>Loading bikes...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-error">
        <p>Failed to load bikes. Please try again.</p>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Bike Management</h1>
        </div>
        <button
          className="btn-primary"
          onClick={() => {
            setEditingBike(null);
            setShowAddModal(true);
          }}
        >
          + Add New Bike
        </button>
      </div>

      <div className="filters-section">
        <div className="filter-group">
          <label>Search</label>
          <input
            type="text"
            placeholder="Search by code or type..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            className="filter-input"
          />
        </div>
        <div className="filter-group">
          <label>Type</label>
          <select
            value={filters.type}
            onChange={(e) => setFilters({ ...filters, type: e.target.value })}
            className="filter-select"
          >
            <option value="">All Types</option>
            <option value="CITY">City</option>
            <option value="ELECTRIC">Electric</option>
            <option value="MOUNTAIN">Mountain</option>
          </select>
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="filter-select"
          >
            <option value="">All Statuses</option>
            <option value="AVAILABLE">Available</option>
            <option value="RENTED">Rented</option>
            <option value="MAINTENANCE">Maintenance</option>
            <option value="OUT_OF_SERVICE">Out of Service</option>
          </select>
        </div>
        <button
          className="btn-secondary"
          onClick={() => setFilters({ type: '', status: '', search: '' })}
        >
          Clear Filters
        </button>
      </div>

      <div className="bikes-table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Type</th>
              <th>Price/Hour</th>
              <th>Status</th>
              <th>Latitude</th>
              <th>Longitude</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {bikes && bikes.length > 0 ? (
              bikes.map((bike: Bike) => (
                <tr key={bike.id}>
                  <td className="bike-code">{bike.bikeCode}</td>
                  <td>{getTypeLabel(bike.type)}</td>
                  <td>{formatPrice(bike.pricePerHour)}</td>
                  <td>
                    <select
                      value={bike.status}
                      onChange={(e) => handleStatusChange(bike.id, e.target.value)}
                      className={`status-select ${getStatusColor(bike.status)}`}
                    >
                      <option value="AVAILABLE">Available</option>
                      <option value="RENTED">Rented</option>
                      <option value="MAINTENANCE">Maintenance</option>
                      <option value="OUT_OF_SERVICE">Out of Service</option>
                    </select>
                  </td>
                  <td className="coord-cell">
                    {bike.currentLatitude != null
                      ? Number(bike.currentLatitude).toFixed(6)
                      : '-'}
                  </td>
                  <td className="coord-cell">
                    {bike.currentLongitude != null
                      ? Number(bike.currentLongitude).toFixed(6)
                      : '-'}
                  </td>
                  <td>
                    <div className="action-buttons">
                      <button
                        className="btn-icon"
                        onClick={() => setEditingBike(bike)}
                        title="Edit"
                      >
                        <Icon name="edit" size={18} />
                      </button>
                      <button
                        className="btn-icon"
                        onClick={() => handleViewOnMap(bike)}
                        title="View on map"
                      >
                        <Icon name="eye" size={18} />
                      </button>
                      {bike.qrCodeUrl && (
                        <button
                          type="button"
                          className="btn-icon"
                          onClick={() => setQrBike(bike)}
                          title="See QR code"
                        >
                          <Icon name="code" size={18} />
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-icon btn-delete"
                        onClick={() => handleDelete(bike)}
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
                <td colSpan={7} className="empty-state">
                  No bikes found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Modal */}
      {(showAddModal || editingBike) && (
        <div className="modal-overlay" onClick={() => {
          setShowAddModal(false);
          setEditingBike(null);
        }}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingBike ? 'Edit Bike' : 'Add New Bike'}</h2>
              <button
                className="modal-close"
                onClick={() => {
                  setShowAddModal(false);
                  setEditingBike(null);
                }}
              >
                <Icon name="close" size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="bike-form">
              <div className="form-group">
                <label htmlFor="bikeCode">Bike Code *</label>
                <input
                  id="bikeCode"
                  name="bikeCode"
                  type="text"
                  required
                  defaultValue={editingBike?.bikeCode}
                  placeholder="e.g., BIKE001"
                />
              </div>
              <div className="form-group">
                <label htmlFor="type">Type *</label>
                <select id="type" name="type" required defaultValue={editingBike?.type}>
                  <option value="">Select type</option>
                  <option value="CITY">City</option>
                  <option value="ELECTRIC">Electric</option>
                  <option value="MOUNTAIN">Mountain</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="pricePerHour">Price per Hour *</label>
                <input
                  id="pricePerHour"
                  name="pricePerHour"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  defaultValue={editingBike?.pricePerHour}
                  placeholder="e.g., 5.00"
                />
              </div>
              <div className="form-group">
                <label htmlFor="startingPrice">Starting Price *</label>
                <input
                  id="startingPrice"
                  name="startingPrice"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  defaultValue={editingBike?.startingPrice || '0'}
                  placeholder="e.g., 1.00"
                />
                <small>Initial fee when starting a rental</small>
              </div>
              {!editingBike && (
                <div className="form-group">
                  <label htmlFor="status">Initial Status</label>
                  <select id="status" name="status" defaultValue="AVAILABLE">
                    <option value="AVAILABLE">Available</option>
                    <option value="MAINTENANCE">Maintenance</option>
                    <option value="OUT_OF_SERVICE">Out of Service</option>
                  </select>
                </div>
              )}
              <div className="form-group">
                <label htmlFor="latitude">Latitude (optional)</label>
                <input
                  id="latitude"
                  name="latitude"
                  type="number"
                  step="0.00000001"
                  defaultValue={editingBike?.currentLatitude || ''}
                  placeholder="e.g., 44.7866"
                />
                <small>Set the bike's location on the map</small>
              </div>
              <div className="form-group">
                <label htmlFor="longitude">Longitude (optional)</label>
                <input
                  id="longitude"
                  name="longitude"
                  type="number"
                  step="0.00000001"
                  defaultValue={editingBike?.currentLongitude || ''}
                  placeholder="e.g., 20.4489"
                />
                <small>Set the bike's location on the map</small>
              </div>
              <div className="form-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setShowAddModal(false);
                    setEditingBike(null);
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
                    : editingBike
                    ? 'Update Bike'
                    : 'Create Bike'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QR Code Modal */}
      {qrBike && (
        <div className="modal-overlay" onClick={() => setQrBike(null)}>
          <div className="modal-content modal-qr" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>QR Code – {qrBike.bikeCode}</h2>
              <button className="modal-close" onClick={() => setQrBike(null)}>
                <Icon name="close" size={20} />
              </button>
            </div>
            <div className="qr-modal-body">
              {qrImageUrl ? (
                <img src={qrImageUrl} alt={`QR code for ${qrBike.bikeCode}`} className="qr-modal-image" />
              ) : (
                <p className="qr-loading">Loading QR code…</p>
              )}
            </div>
            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => setQrBike(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Bikes;
