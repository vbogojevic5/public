import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { formatDateTime, formatPrice } from '../utils';
import Icon from '../components/Icon';
import './Rentals.css';

interface Rental {
  id: string;
  userId: string;
  bikeId: string;
  startTime: string;
  endTime: string | null;
  totalPrice: string | null;
  status: string;
  returnPhotoUrl?: string;
  user: {
    email: string;
    firstName: string;
    lastName: string;
  };
  bike: {
    bikeCode: string;
    type: string;
  };
}

function Rentals() {
  const [filters, setFilters] = useState({
    status: '',
    search: '',
    startDate: '',
    endDate: '',
  });
  const [selectedRental, setSelectedRental] = useState<Rental | null>(null);

  const { data: rentals, isLoading, error } = useQuery({
    queryKey: ['rentals', filters],
    queryFn: async () => {
      const response = await api.get('/admin/rentals');
      let data = response.data.data || [];
      
      // Client-side filtering
      if (filters.status) {
        data = data.filter((rental: Rental) => rental.status === filters.status);
      }
      
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        data = data.filter((rental: Rental) =>
          rental.user.email.toLowerCase().includes(searchLower) ||
          rental.bike.bikeCode.toLowerCase().includes(searchLower)
        );
      }
      
      if (filters.startDate) {
        const startDate = new Date(filters.startDate);
        data = data.filter((rental: Rental) => new Date(rental.startTime) >= startDate);
      }
      
      if (filters.endDate) {
        const endDate = new Date(filters.endDate);
        endDate.setHours(23, 59, 59, 999);
        data = data.filter((rental: Rental) => new Date(rental.startTime) <= endDate);
      }
      
      return data;
    },
  });

  const handleExport = async (format: 'csv' | 'json') => {
    try {
      const response = await api.get(`/admin/export/rentals/${format}`, {
        responseType: 'blob',
      });
      
      const blob = new Blob([response.data]);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `rentals.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      alert('Failed to export rentals');
    }
  };

  const calculateDuration = (startTime: string, endTime: string | null) => {
    if (!endTime) return 'Ongoing';
    
    const start = new Date(startTime);
    const end = new Date(endTime);
    const diffMs = end.getTime() - start.getTime();
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  if (isLoading) {
    return (
      <div className="page-loading">
        <div className="spinner"></div>
        <p>Loading rentals...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-error">
        <p>Failed to load rentals. Please try again.</p>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Rental Management</h1>
        </div>
        <div className="export-buttons">
          <button className="btn-secondary" onClick={() => handleExport('csv')}>
            Export CSV
          </button>
          <button className="btn-secondary" onClick={() => handleExport('json')}>
            Export JSON
          </button>
        </div>
      </div>

      <div className="filters-section">
        <div className="filter-group">
          <label>Search</label>
          <input
            type="text"
            placeholder="Search by user or bike..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            className="filter-input"
          />
        </div>
        <div className="filter-group">
          <label>Status</label>
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="filter-select"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
        <div className="filter-group">
          <label>Start Date</label>
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
            className="filter-input"
          />
        </div>
        <div className="filter-group">
          <label>End Date</label>
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
            className="filter-input"
          />
        </div>
        <button
          className="btn-secondary"
          onClick={() => setFilters({ status: '', search: '', startDate: '', endDate: '' })}
        >
          Clear Filters
        </button>
      </div>

      <div className="rentals-table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Bike</th>
              <th>Start Time</th>
              <th>End Time</th>
              <th>Duration</th>
              <th>Status</th>
              <th>Price</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rentals && rentals.length > 0 ? (
              rentals.map((rental: Rental) => (
                <tr key={rental.id}>
                  <td>{rental.user.email}</td>
                  <td className="bike-code">{rental.bike.bikeCode}</td>
                  <td>{formatDateTime(rental.startTime)}</td>
                  <td>{rental.endTime ? formatDateTime(rental.endTime) : '-'}</td>
                  <td>{calculateDuration(rental.startTime, rental.endTime)}</td>
                  <td>
                    <span className={`status-badge status-${rental.status.toLowerCase()}`}>
                      {rental.status}
                    </span>
                  </td>
                  <td className="price-cell">
                    {rental.totalPrice ? formatPrice(rental.totalPrice) : '-'}
                  </td>
                  <td>
                    <button
                      className="btn-icon"
                      onClick={() => setSelectedRental(rental)}
                      title="View Details"
                    >
                      <Icon name="eye" size={18} />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={8} className="empty-state">
                  No rentals found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Rental Details Modal */}
      {selectedRental && (
        <div className="modal-overlay" onClick={() => setSelectedRental(null)}>
          <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Rental Details</h2>
              <button className="modal-close" onClick={() => setSelectedRental(null)}>
                <Icon name="close" size={20} />
              </button>
            </div>
            <div className="rental-details">
              <div className="details-grid">
                <div className="detail-section">
                  <h3>User Information</h3>
                  <div className="detail-row">
                    <span className="detail-label">Email:</span>
                    <span className="detail-value">{selectedRental.user.email}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Name:</span>
                    <span className="detail-value">
                      {selectedRental.user.firstName} {selectedRental.user.lastName}
                    </span>
                  </div>
                </div>
                <div className="detail-section">
                  <h3>Bike Information</h3>
                  <div className="detail-row">
                    <span className="detail-label">Bike Code:</span>
                    <span className="detail-value">{selectedRental.bike.bikeCode}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Type:</span>
                    <span className="detail-value">{selectedRental.bike.type}</span>
                  </div>
                </div>
                <div className="detail-section">
                  <h3>Rental Information</h3>
                  <div className="detail-row">
                    <span className="detail-label">Start Time:</span>
                    <span className="detail-value">{formatDateTime(selectedRental.startTime)}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">End Time:</span>
                    <span className="detail-value">
                      {selectedRental.endTime ? formatDateTime(selectedRental.endTime) : 'Ongoing'}
                    </span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Duration:</span>
                    <span className="detail-value">
                      {calculateDuration(selectedRental.startTime, selectedRental.endTime)}
                    </span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Status:</span>
                    <span className={`detail-value status-badge status-${selectedRental.status.toLowerCase()}`}>
                      {selectedRental.status}
                    </span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Total Price:</span>
                    <span className="detail-value price-value">
                      {selectedRental.totalPrice ? formatPrice(selectedRental.totalPrice) : '-'}
                    </span>
                  </div>
                </div>
              </div>
              {selectedRental.returnPhotoUrl && (
                <div className="photo-section">
                  <h3>Return Photo</h3>
                  <img
                    src={selectedRental.returnPhotoUrl}
                    alt="Return photo"
                    className="return-photo"
                  />
                </div>
              )}
            </div>
            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => setSelectedRental(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Rentals;
