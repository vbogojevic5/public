import { Outlet, Link, useNavigate } from 'react-router-dom';
import { logout, getCurrentUser } from '../services/authService';
import './Layout.css';

function Layout() {
  const navigate = useNavigate();
  const user = getCurrentUser();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="layout">
      <nav className="sidebar">
        <div className="sidebar-header">
          <h2>Rent a Bike</h2>
          <p>Admin Panel</p>
        </div>
        <ul className="nav-menu">
          <li>
            <Link to="/">Dashboard</Link>
          </li>
          <li>
            <Link to="/bikes">Bikes</Link>
          </li>
          <li>
            <Link to="/users">Users</Link>
          </li>
          <li>
            <Link to="/rentals">Rentals</Link>
          </li>
          <li>
            <Link to="/problems">Problem Reports</Link>
          </li>
        </ul>
        <div className="sidebar-footer">
          <div className="user-info">
            <p>{user?.email}</p>
          </div>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </nav>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}

export default Layout;
