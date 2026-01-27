import { Outlet, Link, useLocation } from 'react-router-dom';
import Header from './Header';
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
              📊 Dashboard
            </Link>
          </li>
          <li>
            <Link to="/bikes" className={isActive('/bikes') ? 'active' : ''}>
              🚲 Bikes
            </Link>
          </li>
          <li>
            <Link to="/users" className={isActive('/users') ? 'active' : ''}>
              👥 Users
            </Link>
          </li>
          <li>
            <Link to="/rentals" className={isActive('/rentals') ? 'active' : ''}>
              📝 Rentals
            </Link>
          </li>
          <li>
            <Link to="/problems" className={isActive('/problems') ? 'active' : ''}>
              ⚠️ Problem Reports
            </Link>
          </li>
          <li>
            <Link to="/parking-zones" className={isActive('/parking-zones') ? 'active' : ''}>
              🅿️ Parking Zones
            </Link>
          </li>
          <li>
            <Link to="/messages" className={isActive('/messages') ? 'active' : ''}>
              💬 Messages
            </Link>
          </li>
          <li>
            <Link to="/settings" className={isActive('/settings') ? 'active' : ''}>
              ⚙️ Settings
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
