import { useQuery } from '@tanstack/react-query';
import api from '../services/api';

function Rentals() {
  const { data: rentals, isLoading } = useQuery({
    queryKey: ['rentals'],
    queryFn: async () => {
      const response = await api.get('/rentals/all');
      return response.data.data;
    },
  });

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div>
      <h1>Rentals</h1>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th>User</th>
            <th>Bike</th>
            <th>Start Time</th>
            <th>End Time</th>
            <th>Status</th>
            <th>Price</th>
          </tr>
        </thead>
        <tbody>
          {rentals?.map((rental: any) => (
            <tr key={rental.id}>
              <td>{rental.user?.email}</td>
              <td>{rental.bike?.bikeCode}</td>
              <td>{new Date(rental.startTime).toLocaleString()}</td>
              <td>{rental.endTime ? new Date(rental.endTime).toLocaleString() : '-'}</td>
              <td>{rental.status}</td>
              <td>${rental.totalPrice || '0'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default Rentals;
