import { Link } from 'react-router-dom';
import { useNotifications } from '../context/NotificationContext';
import './Notifications.css';

export default function Notifications() {
  const { notifications, markAsRead, markAllAsRead, deleteNotification } = useNotifications();

  return (
    <div className="notifications-page">
      <div className="notifications-container">
        <div className="notifications-header">
          <div className="header-text">
            <h1>Notifications</h1>
            <p>Stay updated with your SmartRice activity.</p>
          </div>
          {notifications.length > 0 && (
            <button className="btn-mark-all" onClick={markAllAsRead}>
              Mark all as read
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="empty-notifications">
            <div className="empty-icon">🔕</div>
            <h2>You're all caught up!</h2>
            <p>We'll notify you when there's an update on your account.</p>
            <Link to="/marketplace" className="btn-browse-market">Explore Marketplace</Link>
          </div>
        ) : (
          <div className="notifications-list">
            {notifications.map(notif => (
              <div 
                key={notif.id} 
                className={`notification-card ${!notif.read ? 'unread' : ''}`}
                onClick={() => !notif.read && markAsRead(notif.id)}
              >
                <div className="notif-icon-wrapper">
                  <span className="notif-icon">{notif.icon}</span>
                  {!notif.read && <div className="unread-dot"></div>}
                </div>
                <div className="notif-content">
                  <h3>{notif.title}</h3>
                  <p>{notif.message}</p>
                  <span className="notif-time">{notif.date}</span>
                </div>
                <button 
                  className="btn-delete-notif" 
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteNotification(notif.id);
                  }}
                  title="Delete"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
