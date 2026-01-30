import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Bikes from './pages/Bikes';
import Users from './pages/Users';
import Rentals from './pages/Rentals';
import ProblemReports from './pages/ProblemReports';
import ParkingZones from './pages/ParkingZones';
import Map from './pages/Map';
import Messages from './pages/Messages';
import Notifications from './pages/Notifications';
import Settings from './pages/Settings';
import NotFound from './pages/NotFound';
import Layout from './components/Layout';
import { useAuth } from './services/authService';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }
  
  return <>{children}</>;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="bikes" element={<Bikes />} />
          <Route path="users" element={<Users />} />
          <Route path="rentals" element={<Rentals />} />
          <Route path="problems" element={<ProblemReports />} />
          <Route path="parking-zones" element={<ParkingZones />} />
          <Route path="map" element={<Map />} />
          <Route path="messages" element={<Messages />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
