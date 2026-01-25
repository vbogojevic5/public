import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import './Dashboard.css';

function Dashboard() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['statistics'],
    queryFn: async () => {
      const response = await api.get('/admin/statistics');
      return response.data.data;
    },
  });

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="dashboard">
      <h1>Dashboard</h1>
      <div className="stats-grid">
        <div className="stat-card">
          <h3>Total Users</h3>
          <p className="stat-value">{stats?.users?.total || 0}</p>
        </div>
        <div className="stat-card">
          <h3>Total Bikes</h3>
          <p className="stat-value">{stats?.bikes?.total || 0}</p>
        </div>
        <div className="stat-card">
          <h3>Active Rentals</h3>
          <p className="stat-value">{stats?.rentals?.active || 0}</p>
        </div>
        <div className="stat-card">
          <h3>Total Revenue</h3>
          <p className="stat-value">${parseFloat(stats?.revenue?.total || '0').toFixed(2)}</p>
        </div>
        <div className="stat-card">
          <h3>Pending Problems</h3>
          <p className="stat-value">{stats?.problems?.pending || 0}</p>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
