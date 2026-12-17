import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { formatCurrency } from "./currency";

const API_URL = "http://localhost:5000/api";

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function statusClass(prefix, value) {
  const slug = String(value || "pending")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return `${prefix}-${slug}`;
}

function MyOrders() {
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadOrders = async (silent = false) => {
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

      const response = await fetch(`${API_URL}/orders/my-orders`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load orders");
      }

      setOrders(data.orders || []);

    } catch (err) {
      if (!silent) {
        setError(err.message || "Unable to load orders");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadOrders();

    const interval = setInterval(() => loadOrders(true), 20000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="my-orders-page">
      <div className="my-orders-container">

        <button
          className="orders-back-button"
          onClick={() => navigate("/home")}
        >
          ← Back to Home
        </button>

        <div className="orders-heading-row">
          <div>
            <h1>My Orders</h1>

            <p className="orders-subtitle">
              Track your pre-loved purchases on ReWear.
            </p>
          </div>

          <button
            type="button"
            className="secondary-button"
            onClick={() => loadOrders(true)}
            disabled={refreshing}
          >
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {loading ? (
          <div className="orders-state">Loading your orders...</div>
        ) : error ? (
          <div className="orders-state orders-error">
            <p>{error}</p>
            <button onClick={loadOrders}>Try Again</button>
          </div>
        ) : orders.length === 0 ? (
          <div className="empty-orders">
            <div className="empty-orders-icon">🛍️</div>

            <h2>No orders yet!</h2>

            <p>
              You haven't purchased anything yet. Your orders will appear here
              after you buy a product.
            </p>

            <button onClick={() => navigate("/home")}>
              Explore Products
            </button>
          </div>
        ) : (
          <div className="orders-list">
            {orders.map((order) => {
              const product = order.product || {};
              const address = order.deliveryAddress || {};
              const orderStatus = order.orderStatus || "Pending";
              const paymentStatus = order.paymentStatus || "Cash Pending";

              return (
                <article className="order-card" key={order._id}>
                  {(product.image || order.image) && (
                    <img
                      src={product.image || order.image}
                      alt={order.productTitle || product.title || "Product"}
                    />
                  )}

                  <div className="order-info">
                    <span className="order-id">
                      Order ID: {order._id}
                    </span>

                    <h2>{order.productTitle || product.title || "Product"}</h2>

                    <p>
                      Sold by{" "}
                      <strong>{order.seller?.name || "ReWear Seller"}</strong>
                    </p>

                    <p className="order-date">
                      Ordered on {formatDate(order.createdAt)}
                    </p>

                    <h3>{formatCurrency(order.price ?? product.price ?? 0)}</h3>

                    <p className="order-quantity">
                      Quantity: {order.quantity || 1}
                    </p>

                    <div className="order-badges">
                      <span
                        className={`status-pill ${statusClass(
                          "order",
                          orderStatus
                        )}`}
                      >
                        Order: {orderStatus}
                      </span>

                      <span
                        className={`status-pill ${statusClass(
                          "payment",
                          paymentStatus
                        )}`}
                      >
                        Payment: {paymentStatus}
                      </span>
                    </div>

                    <div className="order-delivery">
                      <h4>Delivery Information</h4>
                      <p>{address.fullName || "—"}</p>
                      <p>{address.phone || "—"}</p>
                      <p>
                        {[address.houseNumber, address.street]
                          .filter(Boolean)
                          .join(", ") || "—"}
                      </p>
                      <p>
                        {[address.city, address.state, address.pincode]
                          .filter(Boolean)
                          .join(", ") || "—"}
                      </p>
                    </div>

                    <div className="cash-collection-note">
                      <h4>Cash on Delivery</h4>
                      <p>
                        Payment method:{" "}
                        {order.paymentMethod || "Cash on Delivery"}
                      </p>
                      <p>
                        {paymentStatus === "Cash Collected"
                          ? "The seller has confirmed receiving your cash payment."
                          : "Pay the seller in cash when you receive the item. The seller will mark the payment as Cash Collected after handover."}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

      </div>
    </main>
  );
}

export default MyOrders;
