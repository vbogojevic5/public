import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { logout, getCurrentUser } from '../services/authService';
import api from '../services/api';
import Icon from './Icon';
import './Header.css';

export interface AdminNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  referenceType: 'problem_report' | 'message';
  referenceId: string;
  createdAt: string;
  isRead: boolean;
}

function Header() {
  const navigate = useNavigate();
  const user = getCurrentUser();
  const isAdmin = user?.role === 'ADMIN';
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 60000);
      return () => clearInterval(interval);
    }
  }, [isAdmin]);

  const fetchNotifications = async () => {
    if (!isAdmin) return;
    try {
      const response = await api.get('/admin/notifications');
      setNotifications(response.data.data || []);
    } catch (error: any) {
      if (error.response?.status === 429 || error.response?.status === 401) return;
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const getNotificationLink = (n: AdminNotification): string => {
    if (n.referenceType === 'problem_report') return `/problems?reportId=${n.referenceId}`;
    if (n.referenceType === 'message') return `/messages?userId=${n.referenceId}`;
    return '/';
  };

  const handleNotificationClick = async (notification: AdminNotification) => {
    setShowNotifications(false);
    try {
      await api.patch(`/admin/notifications/${notification.id}/read`);
      fetchNotifications();
    } catch (error) {
      console.error('Failed to mark notification as read');
    }
    navigate(getNotificationLink(notification));
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="admin-header">
      <div className="header-content">
        <div className="header-left">
        </div>
        <div className="header-right">
          <div className="user-menu">
            {isAdmin && (
            <div className="notification-container">
              <button
                className="notification-button"
                onClick={() => setShowNotifications(!showNotifications)}
                aria-label="Notifications"
              >
                <Icon name="bell" size={20} />
                {unreadCount > 0 && (
                  <span className="notification-badge">{unreadCount}</span>
                )}
              </button>
              {showNotifications && (
                <div className="notification-dropdown">
                  <div className="notification-header">
                    <h3>Notifications</h3>
                    <button onClick={() => setShowNotifications(false)}>
                      <Icon name="close" size={18} />
                    </button>
                  </div>
                  <div className="notification-list">
                    {notifications.length === 0 ? (
                      <div className="notification-empty">No notifications</div>
                    ) : (
                      notifications.slice(0, 10).map((notification) => (
                        <div
                          key={notification.id}
                          className={`notification-item ${!notification.isRead ? 'unread' : ''}`}
                          onClick={() => handleNotificationClick(notification)}
                        >
                          <div className="notification-title">{notification.title}</div>
                          <div className="notification-time">
                            {new Date(notification.createdAt).toLocaleString()}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="notification-footer">
                    <button
                      type="button"
                      className="notification-view-all"
                      onClick={() => {
                        setShowNotifications(false);
                        navigate('/notifications');
                      }}
                    >
                      View all notifications
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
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
