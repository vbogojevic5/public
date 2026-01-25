import { useQuery } from '@tanstack/react-query';
import api from '../services/api';

function Bikes() {
  const { data: bikes, isLoading } = useQuery({
    queryKey: ['bikes'],
    queryFn: async () => {
      const response = await api.get('/bikes');
      return response.data.data;
    },
  });

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div>
      <h1>Bikes</h1>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th>Code</th>
            <th>Type</th>
            <th>Status</th>
            <th>Price/Hour</th>
          </tr>
        </thead>
        <tbody>
          {bikes?.map((bike: any) => (
            <tr key={bike.id}>
              <td>{bike.bikeCode}</td>
              <td>{bike.type}</td>
              <td>{bike.status}</td>
              <td>${bike.pricePerHour}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default Bikes;
