import { useEffect } from 'react';
import Icon from './Icon';
import './Toast.css';

interface ToastProps {
  message: string;
  type?: 'success' | 'error' | 'info' | 'warning';
  duration?: number;
  onClose: () => void;
}

function Toast({ message, type = 'info', duration = 3000, onClose }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const getIcon = () => {
    switch (type) {
      case 'success':
        return <Icon name="check" size={18} />;
      case 'error':
        return <Icon name="cross" size={18} />;
      case 'warning':
        return <Icon name="warning" size={18} />;
      default:
        return <Icon name="info" size={18} />;
    }
  };

  return (
    <div className={`toast toast-${type}`}>
      <span className="toast-icon">{getIcon()}</span>
      <span className="toast-message">{message}</span>
      <button className="toast-close" onClick={onClose}>
        <Icon name="close" size={16} />
      </button>
    </div>
  );
}

export default Toast;
