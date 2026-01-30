import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api, { BACKEND_BASE_URL } from '../services/api';
import { formatDateTime } from '../utils';
import Icon from '../components/Icon';
import './ProblemReports.css';

interface ProblemReport {
  id: string;
  userId: string;
  bikeId?: string;
  rentalId?: string;
  description: string;
  photoUrl?: string;
  status: string;
  createdAt: string;
  user: {
    email: string;
    firstName: string;
    lastName: string;
  };
  bike?: {
    bikeCode: string;
    type: string;
  };
}

function ProblemReports() {
  const [searchParams] = useSearchParams();
  const reportIdFromUrl = searchParams.get('reportId');
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState({
    status: '',
    search: '',
  });
  const [selectedReport, setSelectedReport] = useState<ProblemReport | null>(null);

  const { data: reports, isLoading, error } = useQuery({
    queryKey: ['problemReports', filters],
    queryFn: async () => {
      const params: any = {};
      if (filters.status) params.status = filters.status;
      
      const response = await api.get('/problems/all', { params });
      let data = response.data.data || [];
      
      // Client-side search filter
      if (filters.search) {
        const searchLower = filters.search.toLowerCase();
        data = data.filter((report: ProblemReport) =>
          report.user.email.toLowerCase().includes(searchLower) ||
          report.description.toLowerCase().includes(searchLower) ||
          (report.bike && report.bike.bikeCode.toLowerCase().includes(searchLower))
        );
      }
      
      return data;
    },
  });

  // Open specific report from URL (e.g. from notification click)
  useEffect(() => {
    if (reportIdFromUrl && reports && reports.length > 0) {
      const report = reports.find((r: ProblemReport) => r.id === reportIdFromUrl);
      if (report) setSelectedReport(report);
    }
  }, [reportIdFromUrl, reports]);

  const statusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const response = await api.patch(`/problems/${id}/status`, { status });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['problemReports'] });
      setSelectedReport(null);
      alert('Problem status updated successfully!');
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to update problem status');
    },
  });

  const handleStatusChange = (reportId: string, newStatus: string) => {
    if (confirm('Are you sure you want to update the problem status?')) {
      statusMutation.mutate({ id: reportId, status: newStatus });
    }
  };

  if (isLoading) {
    return (
      <div className="page-loading">
        <div className="spinner"></div>
        <p>Loading problem reports...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-error">
        <p>Failed to load problem reports. Please try again.</p>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Problem Reports</h1>
        </div>
      </div>

      <div className="filters-section">
        <div className="filter-group">
          <label>Search</label>
          <input
            type="text"
            placeholder="Search by user, bike, or description..."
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
            <option value="PENDING">Pending</option>
            <option value="RESOLVED">Resolved</option>
            <option value="DISMISSED">Dismissed</option>
          </select>
        </div>
        <button
          className="btn-secondary"
          onClick={() => setFilters({ status: '', search: '' })}
        >
          Clear Filters
        </button>
      </div>

      <div className="problems-table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Bike</th>
              <th>Description</th>
              <th>Status</th>
              <th>Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {reports && reports.length > 0 ? (
              reports.map((report: ProblemReport) => (
                <tr key={report.id}>
                  <td>{report.user.email}</td>
                  <td>{report.bike?.bikeCode || '-'}</td>
                  <td className="description-cell">
                    {report.description.length > 100
                      ? `${report.description.substring(0, 100)}...`
                      : report.description}
                  </td>
                  <td>
                    <select
                      value={report.status}
                      onChange={(e) => handleStatusChange(report.id, e.target.value)}
                      className={`status-select status-${report.status.toLowerCase()}`}
                    >
                      <option value="PENDING">Pending</option>
                      <option value="RESOLVED">Resolved</option>
                      <option value="DISMISSED">Dismissed</option>
                    </select>
                  </td>
                  <td>{formatDateTime(report.createdAt)}</td>
                  <td>
                    <div className="action-buttons">
                      <button
                        className="btn-icon"
                        onClick={() => setSelectedReport(report)}
                        title="View Details"
                      >
                        <Icon name="eye" size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="empty-state">
                  No problem reports found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Problem Details Modal */}
      {selectedReport && (
        <div className="modal-overlay" onClick={() => setSelectedReport(null)}>
          <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Problem Report Details</h2>
              <button className="modal-close" onClick={() => setSelectedReport(null)}>
                <Icon name="close" size={20} />
              </button>
            </div>
            <div className="problem-details">
              <div className="details-grid">
                <div className="detail-section">
                  <h3>Report Information</h3>
                  <div className="detail-row">
                    <span className="detail-label">Email:</span>
                    <span className="detail-value">{selectedReport.user.email}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Status:</span>
                    <span className={`detail-value status-badge status-${selectedReport.status.toLowerCase()}`}>
                      {selectedReport.status}
                    </span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Reported:</span>
                    <span className="detail-value">{formatDateTime(selectedReport.createdAt)}</span>
                  </div>
                </div>
                <div className="detail-section">
                  <h3>Bike Information</h3>
                  <div className="detail-row">
                    <span className="detail-label">Bike Code:</span>
                    <span className="detail-value">
                      {selectedReport.bike?.bikeCode || 'Not specified'}
                    </span>
                  </div>
                  {selectedReport.bike && (
                    <div className="detail-row">
                      <span className="detail-label">Type:</span>
                      <span className="detail-value">{selectedReport.bike.type}</span>
                    </div>
                  )}
                </div>
              </div>
              <div className="description-section">
                <h3>Description</h3>
                <p className="problem-description">{selectedReport.description}</p>
              </div>
              {selectedReport.photoUrl && (
                <div className="photo-section">
                  <h3>Photo</h3>
                  <img
                    src={selectedReport.photoUrl.startsWith('http') 
                      ? selectedReport.photoUrl 
                      : `${BACKEND_BASE_URL}${selectedReport.photoUrl}`}
                    alt="Problem photo"
                    className="problem-photo"
                    onError={(e) => {
                      console.error('Failed to load image:', selectedReport.photoUrl);
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                </div>
              )}
            </div>
            <div className="modal-actions">
              <select
                value={selectedReport.status}
                onChange={(e) => handleStatusChange(selectedReport.id, e.target.value)}
                className={`status-select status-${selectedReport.status.toLowerCase()}`}
                style={{ padding: '0.5rem 1rem' }}
              >
                <option value="PENDING">Pending</option>
                <option value="RESOLVED">Resolved</option>
                <option value="DISMISSED">Dismissed</option>
              </select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProblemReports;
