import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getSocket } from "./socket";

const API_URL = "http://localhost:5000/api";

function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

function formatTime(value) {
  if (!value) return "";

  return new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function Messages() {
  const navigate = useNavigate();

  const [conversations, setConversations] = useState([]);
  const [currentUserId, setCurrentUserId] = useState(
    () => getStoredUser()?.id || ""
  );
  const [totalUnread, setTotalUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadInbox = async (silent = false) => {
    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/signin");
      return;
    }

    try {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError("");

      const inboxResponse = await fetch(`${API_URL}/messages/inbox`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const data = await inboxResponse.json();

      if (!inboxResponse.ok) {
        throw new Error(data.message || "Unable to load messages");
      }

      setConversations(data.conversations || []);
      setTotalUnread(data.totalUnread || 0);

      if (!currentUserId) {
        const profileResponse = await fetch(`${API_URL}/auth/profile`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (profileResponse.ok) {
          const profile = await profileResponse.json();
          setCurrentUserId(profile.user?._id || profile.user?.id || "");
        }
      }

    } catch (err) {
      if (!silent) {
        setError(err.message || "Unable to load messages");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadInbox();

    const interval = setInterval(() => loadInbox(true), 20000);
    const socket = getSocket();

    const handleMessage = () => loadInbox(true);

    if (socket) {
      socket.on("message:new", handleMessage);
    }

    return () => {
      clearInterval(interval);
      if (socket) {
        socket.off("message:new", handleMessage);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const renderConversation = (conversation) => {
    const product = conversation.product;
    const lastMessageIsMine =
      String(conversation.lastSenderId) === String(currentUserId);

    const content = (
      <>
        {product?.image ? (
          <img
            className="inbox-product-image"
            src={product.image}
            alt={product.title}
          />
        ) : (
          <div className="inbox-product-placeholder">📦</div>
        )}

        <div className="inbox-conversation-body">
          <div className="inbox-conversation-top">
            <h3>{conversation.otherUser?.name || "ReWear User"}</h3>
            <span>{formatTime(conversation.lastMessageAt)}</span>
          </div>

          <p className="inbox-product-title">
            {product?.title || "Product no longer available"}
          </p>

          <p
            className={`inbox-last-message ${
              conversation.unreadCount > 0 ? "unread" : ""
            }`}
          >
            {lastMessageIsMine ? "You: " : ""}
            {conversation.lastMessage}
          </p>
        </div>

        {conversation.unreadCount > 0 && (
          <span className="inbox-unread-badge">
            {conversation.unreadCount > 99 ? "99+" : conversation.unreadCount}
          </span>
        )}
      </>
    );

    if (!conversation.productId) {
      return (
        <div
          className="inbox-conversation disabled"
          key={conversation.conversationId}
        >
          {content}
        </div>
      );
    }

    return (
      <Link
        className={`inbox-conversation ${
          conversation.unreadCount > 0 ? "has-unread" : ""
        }`}
        key={conversation.conversationId}
        to={`/chat/${conversation.productId}/${conversation.otherUser.id}`}
      >
        {content}
      </Link>
    );
  };

  return (
    <main className="messages-page">
      <div className="messages-container">

        <button
          className="orders-back-button"
          onClick={() => navigate("/home")}
        >
          ← Back to Home
        </button>

        <div className="orders-heading-row">
          <div>
            <h1>Messages</h1>

            <p className="messages-subtitle">
              Private conversations with buyers and sellers.
            </p>
          </div>

          <button
            type="button"
            className="secondary-button"
            onClick={() => loadInbox(true)}
            disabled={refreshing}
          >
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {totalUnread > 0 && (
          <p className="inbox-unread-summary">
            {totalUnread} unread {totalUnread === 1 ? "message" : "messages"}
          </p>
        )}

        {loading ? (
          <div className="orders-state">Loading your conversations...</div>
        ) : error ? (
          <div className="orders-state orders-error">
            <p>{error}</p>
            <button onClick={() => loadInbox()}>Try Again</button>
          </div>
        ) : conversations.length === 0 ? (
          <div className="empty-orders">
            <div className="empty-orders-icon">💬</div>
            <h2>No conversations yet</h2>
            <p>
              Contact a seller from a product page to start a conversation.
              Your messages will appear here.
            </p>
            <button onClick={() => navigate("/home")}>
              Explore Products
            </button>
          </div>
        ) : (
          <div className="inbox-list">
            {conversations.map(renderConversation)}
          </div>
        )}

      </div>
    </main>
  );
}

export default Messages;
