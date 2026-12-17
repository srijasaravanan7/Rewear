import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { formatCurrency } from "./currency";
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

function messageStatusLabel(message) {
  if (message.readAt) return "Read";
  if (message.deliveredAt) return "Delivered";
  return "Sent";
}

function MessageTicks({ message }) {
  const status = messageStatusLabel(message);
  const isRead = status === "Read";
  const isDelivered = status === "Delivered" || isRead;

  return (
    <span
      className={`message-ticks ${isRead ? "read" : ""}`}
      aria-label={status}
      title={status}
    >
      {isDelivered ? "✓✓" : "✓"}
    </span>
  );
}

function Chat() {
  const { id, userId } = useParams();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [otherUser, setOtherUser] = useState(null);
  const [currentUserId, setCurrentUserId] = useState(
    () => getStoredUser()?.id || ""
  );
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const messagesEndRef = useRef(null);

  useEffect(() => {
    let ignore = false;

    const loadConversation = async (silent = false) => {
      const token = localStorage.getItem("token");

      if (!token) {
        navigate("/signin");
        return;
      }

      try {
        if (!silent) {
          setLoading(true);
          setError("");
        }

        const response = await fetch(
          `${API_URL}/messages/${id}/${userId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load conversation");
        }

        if (!ignore) {
          let activeUserId = currentUserId;

          if (!activeUserId) {
            const profileResponse = await fetch(`${API_URL}/auth/profile`, {
              headers: { Authorization: `Bearer ${token}` }
            });

            if (profileResponse.ok) {
              const profile = await profileResponse.json();
              activeUserId = profile.user?._id || profile.user?.id || "";
              setCurrentUserId(activeUserId);
            }
          }

          setProduct(data.product);
          setOtherUser(data.otherUser);
          setMessages(data.messages || []);
          setError("");
        }

      } catch (err) {
        if (!ignore && !silent) {
          setError(err.message || "Unable to load conversation");
        }
      } finally {
        if (!ignore && !silent) {
          setLoading(false);
        }
      }
    };

    loadConversation();

    const interval = setInterval(() => {
      loadConversation(true);
    }, 4000);

    return () => {
      ignore = true;
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, userId, navigate]);

  useEffect(() => {
    const socket = getSocket();

    if (!socket) return undefined;

    const handleMessage = (payload) => {
      const incoming = payload?.message || payload;

      if (!incoming) return;

      const productId = String(incoming.product?._id || incoming.product);
      const senderId = String(incoming.sender?._id || incoming.sender);
      const receiverId = String(incoming.receiver?._id || incoming.receiver);
      const me = String(currentUserId);
      const other = String(userId);

      if (productId !== String(id)) return;

      if (!me) {
        // Current user is still loading; the next poll will reconcile.
        return;
      }

      const belongsToConversation =
        (senderId === me && receiverId === other) ||
        (senderId === other && receiverId === me);

      if (!belongsToConversation) return;

      setMessages((current) => {
        if (current.some((item) => item._id === incoming._id)) {
          return current;
        }
        return [...current, incoming];
      });
    };

    const handleStatus = (payload) => {
      if (!payload || !payload.messageId) return;

      const productId = String(payload.product || "");
      if (productId && productId !== String(id)) return;

      setMessages((current) =>
        current.map((item) => {
          if (String(item._id) !== String(payload.messageId)) {
            return item;
          }

          return {
            ...item,
            deliveredAt: payload.deliveredAt || item.deliveredAt || null,
            readAt: payload.readAt || item.readAt || null
          };
        })
      );
    };

    socket.on("message:new", handleMessage);
    socket.on("message:status", handleStatus);

    return () => {
      socket.off("message:new", handleMessage);
      socket.off("message:status", handleStatus);
    };
  }, [id, userId, currentUserId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const handleSend = async (e) => {
    e.preventDefault();

    const trimmedMessage = message.trim();

    if (!trimmedMessage) return;

    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/signin");
      return;
    }

    try {
      setSending(true);
      setError("");

      const response = await fetch(`${API_URL}/messages/send`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          receiver: userId,
          product: id,
          message: trimmedMessage
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to send message");
      }

      setMessage("");

      const refreshResponse = await fetch(
        `${API_URL}/messages/${id}/${userId}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (refreshResponse.ok) {
        const refreshData = await refreshResponse.json();
        setMessages(refreshData.messages || []);
      }

    } catch (err) {
      setError(err.message || "Unable to send message");
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="chat-page">
      <div className="chat-container">

        <header className="chat-header">
          <button
            className="chat-back-button"
            onClick={() => navigate("/messages")}
          >
            ← Inbox
          </button>

          <div className="chat-header-title">
            <h2>
              {otherUser?.name
                ? `Conversation with ${otherUser.name}`
                : "Conversation"}
            </h2>
            <p>Messages are private between you and the other participant.</p>
          </div>
        </header>

        {product && (
          <section className="chat-product">
            {product.image && (
              <img src={product.image} alt={product.title} />
            )}

            <div className="chat-product-info">
              <h3>{product.title}</h3>
              <p>{formatCurrency(product.price)}</p>
              <button
                type="button"
                onClick={() => navigate(`/product/${product.id}`)}
              >
                View Product
              </button>
            </div>
          </section>
        )}

        <section className="chat-messages">
          {loading ? (
            <p className="chat-status">Loading conversation...</p>
          ) : error && messages.length === 0 ? (
            <div className="chat-status chat-error">
              <p>{error}</p>
              <button type="button" onClick={() => window.location.reload()}>
                Try Again
              </button>
            </div>
          ) : messages.length === 0 ? (
            <div className="chat-status">
              <p>No messages yet. Start the conversation below.</p>
            </div>
          ) : (
            messages.map((item) => {
              const senderId = String(item.sender?._id || item.sender);
              const isOwn = senderId === String(currentUserId);

              return (
                <div
                  key={item._id}
                  className={`message-row ${isOwn ? "own" : "other"}`}
                >
                  <div className={`message ${isOwn ? "own" : "other"}`}>
                    <p>{item.message}</p>
                    <span className="message-meta">
                      {isOwn ? "You" : item.sender?.name || otherUser?.name || "User"}
                      {" · "}
                      {formatTime(item.createdAt)}
                      {isOwn && <MessageTicks message={item} />}
                    </span>
                  </div>
                </div>
              );
            })
          )}

          <div ref={messagesEndRef} />
        </section>

        {error && messages.length > 0 && (
          <p className="chat-inline-error">{error}</p>
        )}

        <form className="chat-input-area" onSubmit={handleSend}>
          <input
            type="text"
            placeholder="Write a message..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength="2000"
            disabled={sending}
          />

          <button type="submit" disabled={sending || !message.trim()}>
            {sending ? "Sending..." : "Send"}
          </button>
        </form>

      </div>
    </main>
  );
}

export default Chat;
