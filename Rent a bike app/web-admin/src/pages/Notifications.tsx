import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { getCurrentUser } from '../services/authService';
import Icon from '../components/Icon';
import type { AdminNotification } from '../components/Header';
import './Notifications.css';

function Notifications() {
  const navigate = useNavigate();
  const user = getCurrentUser();
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.role !== 'ADMIN') {
      navigate('/', { replace: true });
      return;
    }
    fetchNotifications();
  }, [user?.role, navigate]);

  const fetchNotifications = async () => {
    try {
      const response = await api.get('/admin/notifications');
      setNotifications(response.data.data || []);
    } catch (error: any) {
      if (error.response?.status === 401) navigate('/login');
    } finally {
      setLoading(false);
    }
  };

  const getNotificationLink = (n: AdminNotification): string => {
    if (n.referenceType === 'problem_report') return `/problems?reportId=${n.referenceId}`;
    if (n.referenceType === 'message') return `/messages?userId=${n.referenceId}`;
    return '/';
  };

  const handleNotificationClick = async (notification: AdminNotification) => {
    try {
      await api.patch(`/admin/notifications/${notification.id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notification.id ? { ...n, isRead: true } : n))
      );
    } catch (error) {
      console.error('Failed to mark notification as read');
    }
    navigate(getNotificationLink(notification));
  };

  if (user?.role !== 'ADMIN') return null;

  if (loading) {
    return (
      <div className="page-container notifications-page">
        <div className="page-loading">
          <div className="spinner" />
          <p>Loading notifications...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container notifications-page">
      <div className="page-header">
        <div>
          <h1>Notifications</h1>
        </div>
      </div>

      <div className="notifications-list-container">
        {notifications.length === 0 ? (
          <div className="notifications-empty">
            <Icon name="bell" size={48} />
            <p>No notifications yet</p>
            <p className="notifications-empty-hint">
              You will see new problem reports and support messages here.
            </p>
          </div>
        ) : (
          <ul className="notifications-list">
            {notifications.map((notification) => (
              <li
                key={notification.id}
                className={`notifications-item ${!notification.isRead ? 'unread' : ''}`}
                onClick={() => handleNotificationClick(notification)}
              >
                <div className="notifications-item-main">
                  <span className="notifications-item-title">{notification.title}</span>
                  <span className="notifications-item-time">
                    {new Date(notification.createdAt).toLocaleString()}
                  </span>
                </div>
                <div className="notifications-item-message">{notification.message}</div>
                <div className="notifications-item-meta">
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default Notifications;
