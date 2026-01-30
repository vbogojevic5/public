import { Outlet, Link, useLocation } from 'react-router-dom';
import Header from './Header';
import Icon from './Icon';
import './Layout.css';

function Layout() {
  const location = useLocation();

  const isActive = (path: string) => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div className="layout">
      <nav className="sidebar">
        <div className="sidebar-header">
          <h2>Admin</h2>
        </div>
        <ul className="nav-menu">
          <li>
            <Link to="/" className={isActive('/') && location.pathname === '/' ? 'active' : ''}>
              <Icon name="dashboard" size={18} /> Dashboard
            </Link>
          </li>
          <li>
            <Link to="/bikes" className={isActive('/bikes') ? 'active' : ''}>
              <Icon name="bike" size={18} /> Bikes
            </Link>
          </li>
          <li>
            <Link to="/users" className={isActive('/users') ? 'active' : ''}>
              <Icon name="users" size={18} /> Users
            </Link>
          </li>
          <li>
            <Link to="/rentals" className={isActive('/rentals') ? 'active' : ''}>
              <Icon name="rentals" size={18} /> Rentals
            </Link>
          </li>
          <li>
            <Link to="/problems" className={isActive('/problems') ? 'active' : ''}>
              <Icon name="warning" size={18} /> Problem Reports
            </Link>
          </li>
          <li>
            <Link to="/parking-zones" className={isActive('/parking-zones') ? 'active' : ''}>
              <Icon name="parking" size={18} /> Parking Zones
            </Link>
          </li>
          <li>
            <Link to="/map" className={isActive('/map') ? 'active' : ''}>
              <Icon name="location" size={18} /> Map View
            </Link>
          </li>
          <li>
            <Link to="/messages" className={isActive('/messages') ? 'active' : ''}>
              <Icon name="messages" size={18} /> Messages
            </Link>
          </li>
          <li>
            <Link to="/settings" className={isActive('/settings') ? 'active' : ''}>
              <Icon name="settings" size={18} /> Settings
            </Link>
          </li>
        </ul>
      </nav>
      <div className="main-content">
        <Header />
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default Layout;
