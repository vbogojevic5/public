import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { logout, getCurrentUser } from '../services/authService';
import api from '../services/api';
import './Header.css';

function Header() {
  const navigate = useNavigate();
  const user = getCurrentUser();
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    fetchUnreadCount();
    fetchNotifications();
    
    // Refresh notifications every 60 seconds (reduced frequency to avoid rate limiting)
    const interval = setInterval(() => {
      fetchUnreadCount();
      fetchNotifications();
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  const fetchUnreadCount = async () => {
    try {
      const response = await api.get('/messages/unread-count');
      setUnreadCount(response.data.data || 0);
    } catch (error: any) {
      // Handle rate limiting gracefully
      if (error.response?.status === 429) {
        // If rate limited, wait longer before next fetch
        console.warn('Rate limited on unread count fetch, will retry later');
        return;
      }
      // Silently fail for other errors - notifications are not critical
    }
  };

  const fetchNotifications = async () => {
    try {
      const response = await api.get('/notifications?limit=10');
      setNotifications(response.data.data || []);
    } catch (error: any) {
      // Handle rate limiting gracefully
      if (error.response?.status === 429) {
        console.warn('Rate limited on notifications fetch, will retry later');
        return;
      }
      // Silently fail for other errors
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleNotificationClick = async (notificationId: string) => {
    try {
      await api.patch(`/notifications/${notificationId}/read`);
      fetchUnreadCount();
      fetchNotifications();
    } catch (error) {
      console.error('Failed to mark notification as read');
    }
  };

  return (
    <header className="admin-header">
      <div className="header-content">
        <div className="header-left">
        </div>
        <div className="header-right">
          <div className="user-menu">
            <div className="notification-container">
              <button
                className="notification-button"
                onClick={() => setShowNotifications(!showNotifications)}
                aria-label="Notifications"
              >
                🔔
                {unreadCount > 0 && (
                  <span className="notification-badge">{unreadCount}</span>
                )}
              </button>
              {showNotifications && (
                <div className="notification-dropdown">
                  <div className="notification-header">
                    <h3>Notifications</h3>
                    <button onClick={() => setShowNotifications(false)}>✕</button>
                  </div>
                  <div className="notification-list">
                    {notifications.length === 0 ? (
                      <div className="notification-empty">No notifications</div>
                    ) : (
                      notifications.map((notification) => (
                        <div
                          key={notification.id}
                          className={`notification-item ${!notification.isRead ? 'unread' : ''}`}
                          onClick={() => handleNotificationClick(notification.id)}
                        >
                          <div className="notification-title">{notification.title}</div>
                          <div className="notification-message">{notification.message}</div>
                          <div className="notification-time">
                            {new Date(notification.createdAt).toLocaleString()}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
            <div className="user-info">
              <span className="user-name">{user?.firstName} {user?.lastName}</span>
            </div>
            <button className="logout-button" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

export default Header;
