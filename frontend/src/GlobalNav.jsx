import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { getSocket, disconnectSocket } from "./socket";

const API_URL = "http://localhost:5000/api";

function formatWhen(value) {
  if (!value) return "";

  const date = new Date(value);
  const diffMinutes = Math.floor((Date.now() - date.getTime()) / 60000);

  if (diffMinutes < 1) return "Just now";
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  if (diffMinutes < 1440) return `${Math.floor(diffMinutes / 60)}h ago`;

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short"
  });
}

function getInitials(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  return parts.slice(0, 2).map((part) => part[0].toUpperCase()).join("");
}

function GlobalNav({ isLoggedIn, currentUser, onLogout }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [messageUnread, setMessageUnread] = useState(0);
  const [loadingNotifications, setLoadingNotifications] = useState(false);

  const panelRef = useRef(null);
  const profileRef = useRef(null);

  const token = isLoggedIn ? localStorage.getItem("token") : null;
  const isAdmin = currentUser?.role === "admin";

  const loadNotifications = async (options = {}) => {
    if (!token) {
      setNotifications([]);
      setUnreadCount(0);
      setMessageUnread(0);
      return;
    }

    const silent = options.silent === true;

    try {
      if (!silent) {
        setLoadingNotifications(true);
      }

      const [notifResponse, messageResponse] = await Promise.all([
        fetch(`${API_URL}/notifications?limit=6`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        fetch(`${API_URL}/messages/unread-count`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);

      if (notifResponse.status === 401 || messageResponse.status === 401) {
        onLogout();
        return;
      }

      const notifData = await notifResponse.json();
      const messageData = await messageResponse.json();

      if (notifResponse.ok) {
        setNotifications(notifData.notifications || []);
        setUnreadCount(notifData.unreadCount || 0);
      }

      if (messageResponse.ok) {
        setMessageUnread(messageData.unreadCount || 0);
      }
    } catch {
      // Keep existing state on transient polling/network errors.
    } finally {
      if (!silent) {
        setLoadingNotifications(false);
      }
    }
  };

  useEffect(() => {
    setMobileOpen(false);
    setPanelOpen(false);
    setProfileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!token) {
      setNotifications([]);
      setUnreadCount(0);
      setMessageUnread(0);
      return undefined;
    }

    loadNotifications();

    const interval = setInterval(() => {
      loadNotifications({ silent: true });
    }, 15000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    if (!token) return undefined;

    const socket = getSocket();

    if (!socket) return undefined;

    const handleRefresh = () => {
      loadNotifications({ silent: true });
    };

    socket.on("notification:new", handleRefresh);
    socket.on("message:new", handleRefresh);

    return () => {
      socket.off("notification:new", handleRefresh);
      socket.off("message:new", handleRefresh);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (panelRef.current && !panelRef.current.contains(event.target)) {
        setPanelOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const handleNotificationClick = async (notification) => {
    if (!token) return;

    try {
      if (!notification.readAt) {
        await fetch(`${API_URL}/notifications/${notification._id}/read`, {
          method: "PUT",
          headers: { Authorization: `Bearer ${token}` }
        });
      }
    } catch {
      // Navigation should still happen even if marking read fails.
    }

    setPanelOpen(false);
    setMobileOpen(false);
    navigate(notification.link || "/notifications");
    loadNotifications({ silent: true });
  };

  const handleMarkAllRead = async () => {
    if (!token) return;

    try {
      const response = await fetch(`${API_URL}/notifications/read-all`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.status === 401) {
        onLogout();
        return;
      }

      if (response.ok) {
        setNotifications((current) =>
          current.map((item) => ({ ...item, readAt: item.readAt || new Date().toISOString() }))
        );
        setUnreadCount(0);
      }
    } catch {
      // Ignore and keep current state.
    }
  };

  const handleLogout = () => {
    disconnectSocket();
    setPanelOpen(false);
    setProfileOpen(false);
    setMobileOpen(false);
    onLogout();
  };

  const navClass = ({ isActive }) =>
    `global-nav-link${isActive ? " active" : ""}`;

  return (
    <header className="global-nav">
      <div className="global-nav-inner">
        <Link to="/" className="global-nav-brand" aria-label="ReWear home">
          <span className="global-nav-logo">R</span>
          <span className="global-nav-wordmark">
            <span className="global-nav-name">ReWear</span>
            <span className="global-nav-tagline">thoughtful resale</span>
          </span>
        </Link>

        <button
          type="button"
          className="global-nav-toggle"
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
          onClick={() => setMobileOpen((value) => !value)}
        >
          <span />
          <span />
          <span />
        </button>

        <div className={`global-nav-main ${mobileOpen ? "open" : ""}`}>
          <nav className="global-nav-links" aria-label="Primary navigation">
            <NavLink to="/" end className={navClass}>
              Home
            </NavLink>

            {isLoggedIn && (
              <>
                <NavLink to="/sell" className={navClass}>
                  Sell
                </NavLink>
                <NavLink to="/my-products" className={navClass}>
                  My Products
                </NavLink>
                <NavLink to="/my-orders" className={navClass}>
                  My Orders
                </NavLink>
                <NavLink to="/seller-orders" className={navClass}>
                  Order Requests
                </NavLink>
                <NavLink to="/messages" className={navClass}>
                  Messages
                  {messageUnread > 0 && (
                    <span className="global-nav-inline-count">{messageUnread}</span>
                  )}
                </NavLink>
                {isAdmin && (
                  <NavLink to="/admin" className={navClass}>
                    Admin
                  </NavLink>
                )}
              </>
            )}
          </nav>

          <div className="global-nav-actions">
            {isLoggedIn ? (
              <>
                <div className="global-nav-notify-wrap" ref={panelRef}>
                  <button
                    type="button"
                    className={`global-nav-icon-button ${panelOpen ? "active" : ""}`}
                    aria-label="Open notifications"
                    onClick={() => {
                      setPanelOpen((value) => !value);
                      setProfileOpen(false);
                      if (!panelOpen) {
                        loadNotifications();
                      }
                    }}
                  >
                    <span className="global-nav-bell" aria-hidden="true">
                      &#128276;
                    </span>
                    {unreadCount > 0 && (
                      <span className="global-nav-badge">
                        {unreadCount > 9 ? "9+" : unreadCount}
                      </span>
                    )}
                  </button>

                  {panelOpen && (
                    <div className="global-nav-panel">
                      <div className="global-nav-panel-head">
                        <div>
                          <p className="global-nav-panel-title">Notifications</p>
                          <p className="global-nav-panel-subtitle">
                            {unreadCount > 0
                              ? `${unreadCount} unread`
                              : "You're all caught up"}
                          </p>
                        </div>

                        {unreadCount > 0 && (
                          <button
                            type="button"
                            className="global-nav-panel-action"
                            onClick={handleMarkAllRead}
                          >
                            Mark all read
                          </button>
                        )}
                      </div>

                      <div className="global-nav-panel-list">
                        {loadingNotifications ? (
                          <p className="global-nav-panel-empty">Loading notifications...</p>
                        ) : notifications.length === 0 ? (
                          <p className="global-nav-panel-empty">
                            No notifications yet. Updates about orders and messages will appear here.
                          </p>
                        ) : (
                          notifications.map((notification) => (
                            <button
                              key={notification._id}
                              type="button"
                              className={`global-nav-notification ${
                                notification.readAt ? "" : "unread"
                              }`}
                              onClick={() => handleNotificationClick(notification)}
                            >
                              <span className="global-nav-notification-dot" aria-hidden="true" />
                              <span className="global-nav-notification-copy">
                                <span className="global-nav-notification-title">
                                  {notification.title}
                                </span>
                                <span className="global-nav-notification-message">
                                  {notification.message}
                                </span>
                                <span className="global-nav-notification-time">
                                  {formatWhen(notification.createdAt)}
                                </span>
                              </span>
                            </button>
                          ))
                        )}
                      </div>

                      <Link
                        to="/notifications"
                        className="global-nav-panel-footer"
                        onClick={() => setPanelOpen(false)}
                      >
                        View all notifications
                      </Link>
                    </div>
                  )}
                </div>

                <div className="global-nav-profile-wrap" ref={profileRef}>
                  <button
                    type="button"
                    className={`global-nav-profile-trigger ${profileOpen ? "active" : ""}`}
                    onClick={() => {
                      setProfileOpen((value) => !value);
                      setPanelOpen(false);
                    }}
                    aria-label="Open profile menu"
                    aria-expanded={profileOpen}
                  >
                    <span className="global-nav-avatar" aria-hidden="true">
                      {getInitials(currentUser?.name)}
                    </span>
                    <span className="global-nav-profile-copy">
                      <span className="global-nav-profile-name">
                        {currentUser?.name || "Account"}
                      </span>
                      <span className="global-nav-profile-role">
                        {isAdmin ? "Admin" : "My account"}
                      </span>
                    </span>
                  </button>

                  {profileOpen && (
                    <div className="global-nav-profile-menu">
                      <Link to="/profile" className="global-nav-profile-menu-item">
                        Profile
                      </Link>
                      <Link to="/my-orders" className="global-nav-profile-menu-item">
                        My Orders
                      </Link>
                      <Link to="/seller-orders" className="global-nav-profile-menu-item">
                        Order Requests
                      </Link>
                      {isAdmin && (
                        <Link to="/admin" className="global-nav-profile-menu-item">
                          Admin Dashboard
                        </Link>
                      )}
                      <button
                        type="button"
                        className="global-nav-profile-menu-item danger"
                        onClick={handleLogout}
                      >
                        Log out
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="global-nav-auth">
                <Link to="/signin" className="global-nav-text-link">
                  Sign in
                </Link>
                <Link to="/signup" className="global-nav-primary-link">
                  Create account
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export default GlobalNav;

