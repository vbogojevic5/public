import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { formatPrice } from '../utils/price';
import Icon from '../components/Icon';
import './Dashboard.css';

function Dashboard() {
  const { data: stats, isLoading, error } = useQuery({
    queryKey: ['statistics'],
    queryFn: async () => {
      const response = await api.get('/admin/statistics');
      return response.data.data;
    },
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  const { data: recentRentals } = useQuery({
    queryKey: ['recentRentals'],
    queryFn: async () => {
      const response = await api.get('/admin/rentals?limit=5');
      return response.data.data || [];
    },
  });

  const { data: recentProblems } = useQuery({
    queryKey: ['recentProblems'],
    queryFn: async () => {
      const response = await api.get('/problems/all?status=PENDING&limit=5');
      return response.data.data || [];
    },
  });

  if (isLoading) {
    return (
      <div className="page-container dashboard">
        <div className="dashboard-loading">
          <div className="spinner"></div>
          <p>Loading dashboard data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container dashboard">
        <div className="dashboard-error">
          <p>Failed to load dashboard data. Please try again.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="page-header">
        <h1>Dashboard</h1>
      </div>

      <div className="stats-grid">
        <div className="stat-card stat-card-users">
          <div className="stat-icon">
            <Icon name="users" size={32} />
          </div>
          <div className="stat-content">
            <h3>Total Users</h3>
            <p className="stat-value">{stats?.users?.total || 0}</p>
          </div>
        </div>
        <div className="stat-card stat-card-bikes">
          <div className="stat-icon">
            <Icon name="bike" size={32} />
          </div>
          <div className="stat-content">
            <h3>Total Bikes</h3>
            <p className="stat-value">{stats?.bikes?.total || 0}</p>
          </div>
        </div>
        <div className="stat-card stat-card-rentals">
          <div className="stat-icon">
            <Icon name="rentals" size={32} />
          </div>
          <div className="stat-content">
            <h3>Active Rentals</h3>
            <p className="stat-value">{stats?.rentals?.active || 0}</p>
          </div>
        </div>
        <div className="stat-card stat-card-revenue">
          <div className="stat-icon">
            <Icon name="money" size={32} />
          </div>
          <div className="stat-content">
            <h3>Total Revenue</h3>
            <p className="stat-value">{formatPrice(stats?.revenue?.total || '0')}</p>
          </div>
        </div>
        <div className="stat-card stat-card-problems">
          <div className="stat-icon">
            <Icon name="warning" size={32} />
          </div>
          <div className="stat-content">
            <h3>Pending Problems</h3>
            <p className="stat-value">{stats?.problems?.pending || 0}</p>
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="dashboard-section">
          <div className="section-header">
            <h2>Recent Rentals</h2>
            <Link to="/rentals" className="section-link">View all →</Link>
          </div>
          <div className="section-content">
            {recentRentals && recentRentals.length > 0 ? (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Bike</th>
                    <th>Start Time</th>
                    <th>Status</th>
                    <th>Price</th>
                  </tr>
                </thead>
                <tbody>
                  {recentRentals.map((rental: any) => (
                    <tr key={rental.id}>
                      <td>{rental.user?.email || 'N/A'}</td>
                      <td>{rental.bike?.bikeCode || 'N/A'}</td>
                      <td>{new Date(rental.startTime).toLocaleString()}</td>
                      <td>
                        <span className={`status-badge status-${rental.status.toLowerCase()}`}>
                          {rental.status}
                        </span>
                      </td>
                      <td>{formatPrice(rental.totalPrice || '0')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="empty-state">No recent rentals</div>
            )}
          </div>
        </div>

        <div className="dashboard-section">
          <div className="section-header">
            <h2>Recent Problem Reports</h2>
            <Link to="/problems" className="section-link">View all →</Link>
          </div>
          <div className="section-content">
            {recentProblems && recentProblems.length > 0 ? (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Bike</th>
                    <th>Description</th>
                    <th>Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentProblems.map((problem: any) => (
                    <tr key={problem.id}>
                      <td>{problem.user?.email || 'N/A'}</td>
                      <td>{problem.bike?.bikeCode || '-'}</td>
                      <td className="description-cell">
                        {problem.description.length > 50
                          ? `${problem.description.substring(0, 50)}...`
                          : problem.description}
                      </td>
                      <td>{new Date(problem.createdAt).toLocaleDateString()}</td>
                      <td>
                        <span className={`status-badge status-${problem.status.toLowerCase()}`}>
                          {problem.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="empty-state">No pending problems</div>
            )}
          </div>
        </div>
      </div>

      <div className="quick-actions">
        <h2>Quick Actions</h2>
        <div className="actions-grid">
          <Link to="/bikes" className="action-card">
            <div className="action-icon">
              <Icon name="plus" size={28} />
            </div>
            <div className="action-text">Add New Bike</div>
          </Link>
          <Link to="/problems" className="action-card">
            <div className="action-icon">
              <Icon name="warning" size={28} />
            </div>
            <div className="action-text">View Problems</div>
          </Link>
          <Link to="/rentals" className="action-card">
            <div className="action-icon">
              <Icon name="dashboard" size={28} />
            </div>
            <div className="action-text">View All Rentals</div>
          </Link>
          <Link to="/users" className="action-card">
            <div className="action-icon">
              <Icon name="users" size={28} />
            </div>
            <div className="action-text">Manage Users</div>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
