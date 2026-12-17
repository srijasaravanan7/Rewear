import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getSocket } from "./socket";

const API_URL = "http://localhost:5000/api";

function formatDateTime(value) {
  if (!value) return "";

  return new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function Notifications() {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState("");
  const [notice, setNotice] = useState("");

  const token = localStorage.getItem("token");

  const loadNotifications = async (silent = false) => {
    if (!token) {
      navigate("/signin");
      return;
    }

    try {
      if (!silent) {
        setLoading(true);
      }
      setError("");

      const response = await fetch(`${API_URL}/notifications?limit=100`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load notifications");
      }

      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (err) {
      if (!silent) {
        setError(err.message || "Unable to load notifications");
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    loadNotifications();

    const interval = setInterval(() => loadNotifications(true), 20000);
    const socket = getSocket();

    const handleNotification = (payload) => {
      const notification = payload?.notification || payload;

      if (!notification) return;

      setNotifications((current) => {
        if (current.some((item) => item._id === notification._id)) {
          return current;
        }
        return [notification, ...current];
      });
      setUnreadCount((count) => count + 1);
    };

    if (socket) {
      socket.on("notification:new", handleNotification);
    }

    return () => {
      clearInterval(interval);
      if (socket) {
        socket.off("notification:new", handleNotification);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const markRead = async (notification) => {
    if (!token || notification.isRead) return;

    try {
      setUpdatingId(notification._id);

      const response = await fetch(
        `${API_URL}/notifications/${notification._id}/read`,
        {
          method: "PUT",
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (!response.ok) {
        throw new Error("Unable to update notification");
      }

      setNotifications((current) =>
        current.map((item) =>
          item._id === notification._id ? { ...item, isRead: true } : item
        )
      );
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (err) {
      setNotice(err.message || "Unable to update notification");
    } finally {
      setUpdatingId("");
    }
  };

  const markAllRead = async () => {
    if (!token || unreadCount === 0) return;

    try {
      const response = await fetch(`${API_URL}/notifications/read-all`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!response.ok) {
        throw new Error("Unable to update notifications");
      }

      setNotifications((current) =>
        current.map((item) => ({ ...item, isRead: true }))
      );
      setUnreadCount(0);
      setNotice("All notifications marked as read.");
    } catch (err) {
      setNotice(err.message || "Unable to update notifications");
    }
  };

  const handleOpen = async (notification) => {
    await markRead(notification);

    if (notification.link) {
      navigate(notification.link);
    }
  };

  const visibleNotifications =
    filter === "unread"
      ? notifications.filter((notification) => !notification.isRead)
      : notifications;

  return (
    <main className="notifications-page">
      <div className="notifications-container">
        <button
          className="orders-back-button"
          onClick={() => navigate("/home")}
        >
          ← Back to Home
        </button>

        <div className="notifications-header">
          <div>
            <h1>Notifications</h1>
            <p className="orders-subtitle">
              Order updates, messages and marketplace activity in one place.
            </p>
          </div>

          <button
            type="button"
            className="secondary-button"
            onClick={markAllRead}
            disabled={unreadCount === 0}
          >
            Mark all as read
          </button>
        </div>

        {notice && <div className="page-notice success">{notice}</div>}

        <div className="notification-filters">
          <button
            type="button"
            className={filter === "all" ? "active" : ""}
            onClick={() => setFilter("all")}
          >
            All
          </button>
          <button
            type="button"
            className={filter === "unread" ? "active" : ""}
            onClick={() => setFilter("unread")}
          >
            Unread {unreadCount > 0 ? `(${unreadCount})` : ""}
          </button>
        </div>

        {loading ? (
          <div className="orders-state">Loading your notifications...</div>
        ) : error ? (
          <div className="orders-state orders-error">
            <p>{error}</p>
            <button onClick={() => loadNotifications()}>Try Again</button>
          </div>
        ) : visibleNotifications.length === 0 ? (
          <div className="empty-orders">
            <div className="empty-orders-icon">🔔</div>
            <h2>
              {filter === "unread"
                ? "No unread notifications"
                : "No notifications yet"}
            </h2>
            <p>
              Order updates and new messages will appear here as they happen.
            </p>
            <button onClick={() => navigate("/home")}>Explore Products</button>
          </div>
        ) : (
          <div className="notifications-list">
            {visibleNotifications.map((notification) => (
              <article
                key={notification._id}
                className={`notification-card ${
                  notification.isRead ? "read" : "unread"
                }`}
              >
                <div className="notification-card-main">
                  <div className="notification-card-top">
                    <h3>{notification.title}</h3>
                    <span>{formatDateTime(notification.createdAt)}</span>
                  </div>

                  <p>{notification.message}</p>

                  <div className="notification-card-actions">
                    {notification.link && (
                      <button
                        type="button"
                        onClick={() => handleOpen(notification)}
                        disabled={updatingId === notification._id}
                      >
                        Open
                      </button>
                    )}

                    {!notification.isRead && (
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => markRead(notification)}
                        disabled={updatingId === notification._id}
                      >
                        Mark as read
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

export default Notifications;
