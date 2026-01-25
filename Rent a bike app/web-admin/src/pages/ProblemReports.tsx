import { useQuery } from '@tanstack/react-query';
import api from '../services/api';

function ProblemReports() {
  const { data: reports, isLoading } = useQuery({
    queryKey: ['problemReports'],
    queryFn: async () => {
      const response = await api.get('/problems/all');
      return response.data.data;
    },
  });

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div>
      <h1>Problem Reports</h1>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th>User</th>
            <th>Bike</th>
            <th>Description</th>
            <th>Status</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>
          {reports?.map((report: any) => (
            <tr key={report.id}>
              <td>{report.user?.email}</td>
              <td>{report.bike?.bikeCode || '-'}</td>
              <td>{report.description}</td>
              <td>{report.status}</td>
              <td>{new Date(report.createdAt).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default ProblemReports;
