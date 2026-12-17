import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { formatCurrency } from "./currency";

const API_URL = "http://localhost:5000/api";
const PAGE_SIZE = 5;

const NEXT_STATUSES = {
  Pending: ["Confirmed", "Cancelled"],
  Confirmed: ["Out for Delivery", "Cancelled"],
  "Out for Delivery": ["Delivered"],
  Delivered: [],
  Cancelled: []
};

const CASH_COLLECTIBLE_STATUSES = ["Confirmed", "Out for Delivery", "Delivered"];
const FILTERS = ["All", "Pending", "Confirmed", "Delivered", "Cancelled"];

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

function IncomingOrders() {
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [selectedStatuses, setSelectedStatuses] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState("");
  const [paymentUpdatingId, setPaymentUpdatingId] = useState("");
  const [notice, setNotice] = useState(null);
  const [statusFilter, setStatusFilter] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);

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

      const response = await fetch(`${API_URL}/orders/seller-orders`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load orders");
      }

      const incomingOrders = data.orders || [];
      setOrders(incomingOrders);

      setSelectedStatuses((current) => {
        const next = { ...current };

        incomingOrders.forEach((order) => {
          if (!next[order._id]) {
            const nextOptions = NEXT_STATUSES[order.orderStatus] || [];
            next[order._id] = nextOptions[0] || "";
          }
        });

        return next;
      });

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

  const filteredOrders = useMemo(() => {
    if (statusFilter === "All") return orders;
    return orders.filter((order) => (order.orderStatus || "Pending") === statusFilter);
  }, [orders, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));

  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredOrders.slice(start, start + PAGE_SIZE);
  }, [filteredOrders, currentPage]);

  const handleStatusChange = (orderId, value) => {
    setSelectedStatuses((current) => ({
      ...current,
      [orderId]: value
    }));
  };

  const applyUpdatedOrder = (updatedOrder) => {
    setOrders((current) =>
      current.map((item) =>
        item._id === updatedOrder._id ? updatedOrder : item
      )
    );

    setSelectedStatuses((current) => ({
      ...current,
      [updatedOrder._id]:
        (NEXT_STATUSES[updatedOrder.orderStatus] || [])[0] || ""
    }));
  };

  const handleUpdateStatus = async (order) => {
    const token = localStorage.getItem("token");
    const nextStatus = selectedStatuses[order._id];

    if (!token) {
      navigate("/signin");
      return;
    }

    if (!nextStatus || nextStatus === order.orderStatus) return;

    try {
      setUpdatingId(order._id);
      setNotice(null);

      const response = await fetch(
        `${API_URL}/orders/${order._id}/status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ orderStatus: nextStatus })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update order status");
      }

      applyUpdatedOrder(data.order);

      setNotice({
        type: "success",
        message: `Order updated to ${data.order.orderStatus}.`
      });

    } catch (err) {
      setNotice({
        type: "error",
        message: err.message || "Unable to update order status"
      });
    } finally {
      setUpdatingId("");
    }
  };

  const handleMarkCashCollected = async (order) => {
    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/signin");
      return;
    }

    const confirmed = window.confirm(
      `Confirm that you have received ${formatCurrency(order.price)} in cash from ${
        order.buyer?.name || "the buyer"
      }. This will update the payment status for the buyer.`
    );

    if (!confirmed) return;

    try {
      setPaymentUpdatingId(order._id);
      setNotice(null);

      const response = await fetch(
        `${API_URL}/orders/${order._id}/payment`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ paymentStatus: "Cash Collected" })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update payment status");
      }

      applyUpdatedOrder(data.order);

      setNotice({
        type: "success",
        message: "Cash payment marked as collected. The buyer has been notified."
      });

    } catch (err) {
      setNotice({
        type: "error",
        message: err.message || "Unable to update payment status"
      });
    } finally {
      setPaymentUpdatingId("");
    }
  };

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
            <h1>Order Requests</h1>

            <p className="orders-subtitle">
              Manage order requests placed for the products you have listed.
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

        <div className="cod-info-banner">
          <strong>Cash on Delivery</strong>
          <p>
            Collect cash directly from the buyer when you hand over the item.
            ReWear does not use a courier or payment gateway for these orders.
            Mark cash as collected only after you have received it.
          </p>
        </div>

        {notice && (
          <div className={`page-notice ${notice.type}`}>
            {notice.message}
          </div>
        )}

        {loading ? (
          <div className="orders-state">Loading order requests...</div>
        ) : error ? (
          <div className="orders-state orders-error">
            <p>{error}</p>
            <button onClick={() => loadOrders()}>Try Again</button>
          </div>
        ) : orders.length === 0 ? (
          <div className="empty-orders">
            <div className="empty-orders-icon">📦</div>
            <h2>No order requests yet</h2>
            <p>
              Order requests for your listed products will appear here. Keep your
              listings accurate and available.
            </p>
            <button onClick={() => navigate("/my-products")}>
              View My Products
            </button>
          </div>
        ) : (
          <>
            <div className="orders-toolbar">
              <div className="orders-filters" aria-label="Filter order requests">
                {FILTERS.map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    className={`orders-filter-pill ${statusFilter === filter ? "active" : ""}`}
                    onClick={() => setStatusFilter(filter)}
                  >
                    {filter}
                  </button>
                ))}
              </div>

              <p className="orders-count-note">
                Showing {paginatedOrders.length} of {filteredOrders.length} order
                {filteredOrders.length === 1 ? "" : "s"}
              </p>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="orders-state">No order requests match this filter.</div>
            ) : (
              <>
                <div className="orders-list">
                  {paginatedOrders.map((order) => {
                    const product = order.product || {};
                    const address = order.deliveryAddress || {};
                    const currentStatus = order.orderStatus || "Pending";
                    const paymentStatus = order.paymentStatus || "Cash Pending";
                    const nextStatuses = NEXT_STATUSES[currentStatus] || [];
                    const canUpdate =
                      nextStatuses.length > 0 &&
                      selectedStatuses[order._id] &&
                      selectedStatuses[order._id] !== currentStatus;

                    const canCollectCash =
                      paymentStatus === "Cash Pending" &&
                      CASH_COLLECTIBLE_STATUSES.includes(currentStatus);

                    return (
                      <article className="order-card incoming-order-card" key={order._id}>
                        {(product.image || order.image) && (
                          <img
                            src={product.image || order.image}
                            alt={order.productTitle || product.title || "Product"}
                          />
                        )}

                        <div className="order-info">
                          <span className="order-id">Order ID: {order._id}</span>

                          <h2>{order.productTitle || product.title || "Product"}</h2>

                          <p>
                            Buyer: <strong>{order.buyer?.name || "ReWear User"}</strong>
                          </p>

                          <p className="order-date">
                            Ordered on {formatDate(order.createdAt)}
                          </p>

                          <h3>{formatCurrency(order.price)}</h3>

                          <p className="order-quantity">
                            Quantity: {order.quantity || 1}
                          </p>

                          <div className="order-badges">
                            <span className={`status-pill ${statusClass("order", currentStatus)}`}>
                              Order: {currentStatus}
                            </span>

                            <span className={`status-pill ${statusClass("payment", paymentStatus)}`}>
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
                            <h4>Cash Collection</h4>
                            <p>
                              {paymentStatus === "Cash Collected"
                                ? `Cash collected${
                                    order.paymentCollectedAt
                                      ? ` on ${formatDate(order.paymentCollectedAt)}`
                                      : ""
                                  }.`
                                : canCollectCash
                                  ? `Collect ${formatCurrency(order.price)} in cash at handover, then confirm it here.`
                                  : "Cash can be marked as collected after you confirm the order."}
                            </p>

                            {canCollectCash && (
                              <button
                                type="button"
                                className="cash-collected-button"
                                onClick={() => handleMarkCashCollected(order)}
                                disabled={paymentUpdatingId === order._id}
                              >
                                {paymentUpdatingId === order._id
                                  ? "Updating..."
                                  : "Mark Cash Collected"}
                              </button>
                            )}
                          </div>

                          {nextStatuses.length > 0 ? (
                            <div className="order-status-controls">
                              <label htmlFor={`status-${order._id}`}>
                                Update delivery status
                              </label>

                              <select
                                id={`status-${order._id}`}
                                value={selectedStatuses[order._id] || ""}
                                onChange={(e) =>
                                  handleStatusChange(order._id, e.target.value)
                                }
                                disabled={updatingId === order._id}
                              >
                                {nextStatuses.map((status) => (
                                  <option key={status} value={status}>
                                    {status}
                                  </option>
                                ))}
                              </select>

                              <button
                                type="button"
                                onClick={() => handleUpdateStatus(order)}
                                disabled={
                                  updatingId === order._id || !canUpdate
                                }
                              >
                                {updatingId === order._id
                                  ? "Updating..."
                                  : "Update Status"}
                              </button>
                            </div>
                          ) : (
                            <p className="payment-method-note">
                              No further delivery status updates are available for
                              this order.
                            </p>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>

                {totalPages > 1 && (
                  <div className="orders-pagination" aria-label="Order requests pagination">
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                    >
                      Previous
                    </button>

                    <div className="orders-page-numbers">
                      {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
                        <button
                          key={page}
                          type="button"
                          className={`orders-page-number ${page === currentPage ? "active" : ""}`}
                          onClick={() => setCurrentPage(page)}
                          aria-current={page === currentPage ? "page" : undefined}
                        >
                          {page}
                        </button>
                      ))}
                    </div>

                    <span className="orders-page-info">
                      Page {currentPage} of {totalPages}
                    </span>

                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        )}

      </div>
    </main>
  );
}

export default IncomingOrders;
