import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { formatDate } from '../utils';
import Icon from '../components/Icon';
import './Users.css';

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: string;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: string;
}

function Users() {
  const queryClient = useQueryClient();
  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({
    role: '',
    status: '',
  });
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const { data: usersData, isLoading, error } = useQuery({
    queryKey: ['users', filters],
    queryFn: async () => {
      const response = await api.get('/admin/users');
      let data = response.data.data || [];
      
      if (filters.role) {
        data = data.filter((user: User) => user.role === filters.role);
      }
      
      if (filters.status) {
        const isActive = filters.status === 'active';
        data = data.filter((user: User) => user.isActive === isActive);
      }
      
      return data;
    },
  });

  const users = useMemo(() => {
    const data = usersData ?? [];
    if (!searchInput.trim()) return data;
    const searchLower = searchInput.toLowerCase();
    return data.filter((user: User) =>
      user.email.toLowerCase().includes(searchLower) ||
      user.firstName.toLowerCase().includes(searchLower) ||
      user.lastName.toLowerCase().includes(searchLower) ||
      (user.phone && user.phone.includes(searchLower))
    );
  }, [usersData, searchInput]);

  const statusMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const response = await api.patch(`/admin/users/${id}/status`, { isActive });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      alert('User status updated successfully!');
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to update user status');
    },
  });

  const handleExport = async (format: 'csv' | 'json') => {
    try {
      const response = await api.get(`/admin/export/users/${format}`, {
        responseType: 'blob',
      });

      const blob = new Blob([response.data]);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `users.${format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      alert('Failed to export users');
    }
  };

  const handleStatusToggle = (user: User) => {
    const action = user.isActive ? 'deactivate' : 'activate';
    if (confirm(`Are you sure you want to ${action} this user?`)) {
      statusMutation.mutate({ id: user.id, isActive: !user.isActive });
    }
  };

  if (isLoading) {
    return (
      <div className="page-loading">
        <div className="spinner"></div>
        <p>Loading users...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-error">
        <p>Failed to load users. Please try again.</p>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>User Management</h1>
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
            placeholder="Search by email, name, or phone..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="filter-input"
          />
        </div>
        <div className="filter-group">
          <label>Role</label>
          <select
            value={filters.role}
            onChange={(e) => setFilters({ ...filters, role: e.target.value })}
            className="filter-select"
          >
            <option value="">All Roles</option>
            <option value="USER">User</option>
            <option value="ADMIN">Admin</option>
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
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
        <button
          className="btn-secondary"
          onClick={() => { setFilters({ role: '', status: '' }); setSearchInput(''); }}
        >
          Clear Filters
        </button>
      </div>

      <div className="users-table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Email</th>
              <th>Name</th>
              <th>Phone</th>
              <th>Role</th>
              <th>Status</th>
              <th>Email Verified</th>
              <th>Joined</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users && users.length > 0 ? (
              users.map((user: User) => (
                <tr key={user.id}>
                  <td className="user-email">{user.email}</td>
                  <td>{user.firstName} {user.lastName}</td>
                  <td>{user.phone || '-'}</td>
                  <td>
                    <span className={`role-badge role-${user.role.toLowerCase()}`}>
                      {user.role}
                    </span>
                  </td>
                  <td>
                    <span className={`status-badge ${user.isActive ? 'status-active' : 'status-inactive'}`}>
                      {user.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    {user.emailVerified ? (
                      <span className="verified-badge">
                        <Icon name="check" size={14} /> Verified
                      </span>
                    ) : (
                      <span className="unverified-badge">
                        <Icon name="cross" size={14} /> Unverified
                      </span>
                    )}
                  </td>
                  <td>{formatDate(user.createdAt)}</td>
                  <td>
                    <div className="action-buttons">
                      <button
                        className="btn-icon"
                        onClick={() => setSelectedUser(user)}
                        title="View Details"
                      >
                        <Icon name="eye" size={18} />
                      </button>
                      <button
                        className={`btn-icon ${user.isActive ? 'btn-deactivate' : 'btn-activate'}`}
                        onClick={() => handleStatusToggle(user)}
                        title={user.isActive ? 'Deactivate' : 'Activate'}
                      >
                        {user.isActive ? (
                          <Icon name="lock" size={18} />
                        ) : (
                          <Icon name="unlock" size={18} />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={8} className="empty-state">
                  No users found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* User Details Modal */}
      {selectedUser && (
        <div className="modal-overlay" onClick={() => setSelectedUser(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>User Details</h2>
              <button className="modal-close" onClick={() => setSelectedUser(null)}>
                <Icon name="close" size={20} />
              </button>
            </div>
            <div className="user-details">
              <div className="detail-row">
                <span className="detail-label">Email:</span>
                <span className="detail-value">{selectedUser.email}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Name:</span>
                <span className="detail-value">
                  {selectedUser.firstName} {selectedUser.lastName}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Phone:</span>
                <span className="detail-value">{selectedUser.phone || 'Not provided'}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Role:</span>
                <span className={`detail-value role-badge role-${selectedUser.role.toLowerCase()}`}>
                  {selectedUser.role}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Status:</span>
                <span className={`detail-value status-badge ${selectedUser.isActive ? 'status-active' : 'status-inactive'}`}>
                  {selectedUser.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Email Verified:</span>
                <span className="detail-value">
                  {selectedUser.emailVerified ? (
                    <span className="verified-badge">
                      <Icon name="check" size={14} /> Verified
                    </span>
                  ) : (
                    <span className="unverified-badge">
                      <Icon name="cross" size={14} /> Unverified
                    </span>
                  )}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Joined:</span>
                <span className="detail-value">{formatDate(selectedUser.createdAt)}</span>
              </div>
            </div>
            <div className="modal-actions">
              <button
                className={`btn-primary ${selectedUser.isActive ? 'btn-danger' : ''}`}
                onClick={() => {
                  handleStatusToggle(selectedUser);
                  setSelectedUser(null);
                }}
              >
                {selectedUser.isActive ? 'Deactivate User' : 'Activate User'}
              </button>
              <button className="btn-secondary" onClick={() => setSelectedUser(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Users;
