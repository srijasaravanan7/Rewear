import { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { formatCurrency } from "./currency";

const API_URL = "http://localhost:5000/api";

function StatCard({ label, value, hint, onClick, ariaLabel }) {
  const className = onClick ? "admin-stat-card admin-stat-card--clickable" : "admin-stat-card";
  if (onClick) {
    return (
      <button type="button" className={className} onClick={onClick} aria-label={ariaLabel || `View ${label}`}>
        <p className="admin-stat-label">{label}</p>
        <p className="admin-stat-value">{value}</p>
        {hint && <p className="admin-stat-hint">{hint}</p>}
        <span className="admin-stat-card-cta">View details</span>
      </button>
    );
  }
  return (
    <div className={className}>
      <p className="admin-stat-label">{label}</p>
      <p className="admin-stat-value">{value}</p>
      {hint && <p className="admin-stat-hint">{hint}</p>}
    </div>
  );
}

function AdminDashboard({ currentUser }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [busyKey, setBusyKey] = useState("");
  const [view, setView] = useState("overview");
  const [userSearch, setUserSearch] = useState("");
  const [userFilter, setUserFilter] = useState("all");
  const [userPage, setUserPage] = useState(1);

  const userCounts = useMemo(() => {
    const all = users.length;
    const admins = users.filter((u) => u.role === "admin").length;
    const buyers = users.filter((u) => u.role === "user").length;
    const sellers = users.filter((u) => u.role === "user").length;
    return { all, admins, buyers, sellers };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      const roleOk =
        userFilter === "all" ||
        (userFilter === "admins" && u.role === "admin") ||
        (userFilter === "buyers" && u.role === "user") ||
        (userFilter === "sellers" && u.role === "user");
      if (!roleOk) return false;
      if (!q) return true;
      const name = String(u.name || "").toLowerCase();
      const email = String(u.email || "").toLowerCase();
      const phone = String(u.phone || "").toLowerCase();
      return name.includes(q) || email.includes(q) || phone.includes(q);
    });
  }, [users, userSearch, userFilter]);

  const token = localStorage.getItem("token");

  const goToView = (nextView) => {
    setView(nextView);
    setError("");
    setNotice("");
    if (nextView === "users") {
      setUserSearch("");
      setUserFilter("all");
      setUserPage(1);
    }
  };

  const loadAll = async () => {
    if (!token) return;

    try {
      setLoading(true);
      setError("");

      const headers = { Authorization: `Bearer ${token}` };
      const [overviewRes, usersRes, productsRes, ordersRes] = await Promise.all([
        fetch(`${API_URL}/admin/overview`, { headers }),
        fetch(`${API_URL}/admin/users`, { headers }),
        fetch(`${API_URL}/admin/products`, { headers }),
        fetch(`${API_URL}/admin/orders`, { headers })
      ]);

      const [overviewData, usersData, productsData, ordersData] = await Promise.all([
        overviewRes.json(),
        usersRes.json(),
        productsRes.json(),
        ordersRes.json()
      ]);

      if (!overviewRes.ok) throw new Error(overviewData.message || "Unable to load admin overview");
      if (!usersRes.ok) throw new Error(usersData.message || "Unable to load users");
      if (!productsRes.ok) throw new Error(productsData.message || "Unable to load products");
      if (!ordersRes.ok) throw new Error(ordersData.message || "Unable to load orders");

      setOverview(overviewData);
      setUsers(usersData.users || []);
      setProducts(productsData.products || []);
      setOrders(ordersData.orders || []);
    } catch (err) {
      setError(err.message || "Unable to load admin dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateUser = async (userId, patch) => {
    try {
      setBusyKey(`user-${userId}`);
      setNotice("");
      setError("");

      const response = await fetch(`${API_URL}/admin/users/${userId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(patch)
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to update user");

      setNotice(data.message || "User updated.");
      await loadAll();
    } catch (err) {
      setError(err.message || "Unable to update user");
    } finally {
      setBusyKey("");
    }
  };

  const updateProductStatus = async (productId, status) => {
    try {
      setBusyKey(`product-${productId}`);
      setNotice("");
      setError("");

      const response = await fetch(`${API_URL}/admin/products/${productId}/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to update product");

      setNotice(data.message || "Product updated.");
      await loadAll();
    } catch (err) {
      setError(err.message || "Unable to update product");
    } finally {
      setBusyKey("");
    }
  };

  if (!token) {
    return <Navigate to="/signin" replace />;
  }

  if (currentUser?.role !== "admin") {
    return (
      <main className="profile-page">
        <div className="profile-container">
          <div className="orders-state orders-error">
            <h2>Access denied</h2>
            <p>You do not have permission to view the admin dashboard.</p>
          </div>
        </div>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="profile-page">
        <div className="profile-container">
          <div className="orders-state">Loading admin dashboard...</div>
        </div>
      </main>
    );
  }

  const stats = overview?.stats;

  const renderOverview = () => (
    <>
      <section className="profile-card profile-hero-card admin-hero">
        <div className="profile-copy">
          <p className="orders-kicker">Admin dashboard</p>
          <h1>ReWear overview</h1>
          <p className="profile-subtitle">Select a statistic to view details.</p>
        </div>
        <div className="profile-actions">
          <button type="button" className="admin-action-btn admin-action-btn-secondary" onClick={loadAll}>
            Refresh
          </button>
        </div>
      </section>

      {error && <div className="profile-form-message error">{error}</div>}
      {notice && <div className="profile-form-message success">{notice}</div>}

      {stats && (
        <section className="admin-stats-grid" aria-label="Dashboard statistics">
          <StatCard
            label="Total users"
            value={stats.users.total}
            hint={`${stats.users.active} active`}
            onClick={() => goToView("users")}
          />
          <StatCard
            label="Buyers / Sellers"
            value={`${stats.users.buyers} / ${stats.users.sellers}`}
            hint="Based on real activity"
            onClick={() => goToView("buyersSellers")}
          />
          <StatCard
            label="Admins"
            value={stats.users.admins}
            hint={`${stats.users.inactive} inactive users`}
            onClick={() => goToView("admins")}
          />
          <StatCard
            label="Products"
            value={stats.products.total}
            hint={`${stats.products.available} available, ${stats.products.sold} sold`}
            onClick={() => goToView("products")}
          />
          <StatCard
            label="Orders"
            value={stats.orders.total}
            hint={`${stats.orders.pending} pending`}
            onClick={() => goToView("orders")}
          />
          <StatCard
            label="Cash pending"
            value={stats.orders.cashPending}
            hint={`${stats.orders.cashCollected} collected`}
            onClick={() => goToView("cashPending")}
          />
          <StatCard
            label="Messages"
            value={stats.messages.total}
            hint={`${stats.messages.unread} unread`}
            onClick={() => goToView("messages")}
          />
          <StatCard
            label="Notifications"
            value={stats.notifications.total}
            hint={`${stats.notifications.unread} unread`}
            onClick={() => goToView("notifications")}
          />
        </section>
      )}
    </>
  );

  const renderDetailHeader = (title) => (
    <div className="admin-detail-head">
      <div>
        <p className="orders-kicker">Admin dashboard</p>
        <h2 className="admin-detail-title">{title}</h2>
      </div>
      <div className="admin-detail-actions">
        <button type="button" className="admin-action-btn admin-action-btn-secondary" onClick={() => setView("overview")}>
          Back to Dashboard
        </button>
      </div>
    </div>
  );

  const cashPendingOrders = orders.filter((o) => {
    const ps = String(o.paymentStatus || "").toLowerCase();
    return ps.includes("pending") || ps.includes("cash");
  });
  const buyersSellersUsers = users.filter((u) => u.role !== "admin");
  const adminUsers = users.filter((u) => u.role === "admin");

  const userPageSize = 10;
  const userTotalPages = Math.max(1, Math.ceil(filteredUsers.length / userPageSize));
  const safeUserPage = Math.min(userPage, userTotalPages);
  const pagedUsers = filteredUsers.slice((safeUserPage - 1) * userPageSize, safeUserPage * userPageSize);

  return (
    <main className="profile-page admin-page">
      <div className="profile-container">
        {view === "overview" && renderOverview()}

        {view !== "overview" && (
          <section className="profile-card admin-detail-view">
            {view === "users" && renderDetailHeader("User management")}
            {view === "buyersSellers" && renderDetailHeader("Buyers and sellers")}
            {view === "admins" && renderDetailHeader("Admins")}
            {view === "products" && renderDetailHeader("Product management")}
            {view === "orders" && renderDetailHeader("Order management")}
            {view === "cashPending" && renderDetailHeader("Cash pending")}
            {view === "messages" && renderDetailHeader("Messages")}
            {view === "notifications" && renderDetailHeader("Notifications")}

            {error && <div className="profile-form-message error">{error}</div>}
            {notice && <div className="profile-form-message success">{notice}</div>}

            {view === "users" && (
              <>
                {stats && (
                  <div className="admin-detail-summary">
                    <span className="admin-panel-count">Total {stats.users.total}</span>
                    <span className="admin-panel-count">Active {stats.users.active}</span>
                    <span className="admin-panel-count">Inactive {stats.users.inactive}</span>
                  </div>
                )}
                <div className="admin-user-controls">
                  <div className="admin-user-search">
                    <label htmlFor="admin-user-search" className="admin-user-search-label">Search users</label>
                    <input
                      id="admin-user-search"
                      className="admin-user-search-input"
                      type="text"
                      placeholder="Name, email, or phone"
                      value={userSearch}
                      onChange={(e) => {
                        setUserSearch(e.target.value);
                        setUserPage(1);
                      }}
                    />
                  </div>
                  <div className="admin-user-filters" role="group" aria-label="User filters">
                    <button
                      type="button"
                      className={`admin-user-filter-btn${userFilter === "all" ? " active" : ""}`}
                      onClick={() => {
                        setUserFilter("all");
                        setUserPage(1);
                      }}
                    >
                      All Users ({userCounts.all})
                    </button>
                    <button
                      type="button"
                      className={`admin-user-filter-btn${userFilter === "buyers" ? " active" : ""}`}
                      onClick={() => {
                        setUserFilter("buyers");
                        setUserPage(1);
                      }}
                    >
                      Buyers ({userCounts.buyers})
                    </button>
                    <button
                      type="button"
                      className={`admin-user-filter-btn${userFilter === "sellers" ? " active" : ""}`}
                      onClick={() => {
                        setUserFilter("sellers");
                        setUserPage(1);
                      }}
                    >
                      Sellers ({userCounts.sellers})
                    </button>
                    <button
                      type="button"
                      className={`admin-user-filter-btn${userFilter === "admins" ? " active" : ""}`}
                      onClick={() => {
                        setUserFilter("admins");
                        setUserPage(1);
                      }}
                    >
                      Admins ({userCounts.admins})
                    </button>
                  </div>
                </div>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pagedUsers.map((user) => {
                        const isSelf = String(user.id) === String(currentUser?.id);
                        return (
                          <tr key={user.id}>
                            <td>
                              <div className="admin-cell-primary">{user.name}</div>
                              <div className="admin-cell-secondary">{user.phone || "No phone"}</div>
                            </td>
                            <td className="admin-cell-email">{user.email}</td>
                            <td>{user.role}</td>
                            <td>{user.isActive ? "Active" : "Inactive"}</td>
                            <td className="admin-actions-cell">
                              <button
                                type="button"
                                className="admin-small-button"
                                disabled={busyKey === `user-${user.id}` || isSelf}
                                onClick={() => updateUser(user.id, { role: user.role === "admin" ? "user" : "admin" })}
                              >
                                {user.role === "admin" ? "Make user" : "Make admin"}
                              </button>
                              <button
                                type="button"
                                className="admin-small-button secondary"
                                disabled={busyKey === `user-${user.id}` || isSelf}
                                onClick={() => updateUser(user.id, { isActive: !user.isActive })}
                              >
                                {user.isActive ? "Deactivate" : "Activate"}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {filteredUsers.length === 0 && (
                  <p className="profile-note admin-no-results">No matching users found.</p>
                )}
                {filteredUsers.length > 0 && (
                  <div className="admin-pagination-row">
                    <span className="admin-pagination-info">
                      Page {safeUserPage} of {userTotalPages} ({filteredUsers.length} user{filteredUsers.length === 1 ? "" : "s"})
                    </span>
                    <div className="admin-pagination-actions">
                      <button
                        type="button"
                        className="admin-action-btn admin-action-btn-secondary admin-page-btn"
                        disabled={safeUserPage <= 1}
                        onClick={() => setUserPage((p) => Math.max(1, p - 1))}
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        className="admin-action-btn admin-action-btn-secondary admin-page-btn"
                        disabled={safeUserPage >= userTotalPages}
                        onClick={() => setUserPage((p) => Math.min(userTotalPages, p + 1))}
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {view === "buyersSellers" && (
              <>
                {stats && (
                  <div className="admin-detail-summary">
                    <span className="admin-panel-count">Buyers {stats.users.buyers}</span>
                    <span className="admin-panel-count">Sellers {stats.users.sellers}</span>
                  </div>
                )}
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {buyersSellersUsers.map((user) => (
                        <tr key={user.id}>
                          <td>
                            <div className="admin-cell-primary">{user.name}</div>
                            <div className="admin-cell-secondary">{user.phone || "No phone"}</div>
                          </td>
                          <td className="admin-cell-email">{user.email}</td>
                          <td>{user.role}</td>
                          <td>{user.isActive ? "Active" : "Inactive"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {view === "admins" && (
              <>
                {stats && (
                  <div className="admin-detail-summary">
                    <span className="admin-panel-count">Admins {stats.users.admins}</span>
                  </div>
                )}
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {adminUsers.map((user) => (
                        <tr key={user.id}>
                          <td>
                            <div className="admin-cell-primary">{user.name}</div>
                            <div className="admin-cell-secondary">{user.phone || "No phone"}</div>
                          </td>
                          <td className="admin-cell-email">{user.email}</td>
                          <td>{user.isActive ? "Active" : "Inactive"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {view === "products" && (
              <>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Seller</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map((product) => (
                        <tr key={product.id}>
                          <td>
                            <div className="admin-cell-primary">{product.title}</div>
                            <div className="admin-cell-secondary">{formatCurrency(product.price)}</div>
                          </td>
                          <td className="admin-cell-email">{product.seller?.email || "—"}</td>
                          <td>{product.status}</td>
                          <td>
                            <select
                              className="admin-select"
                              value={product.status}
                              disabled={busyKey === `product-${product.id}`}
                              onChange={(e) => updateProductStatus(product.id, e.target.value)}
                            >
                              <option value="Available">Available</option>
                              <option value="Sold">Sold</option>
                              <option value="Removed">Removed</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {view === "orders" && (
              <>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Buyer / Seller</th>
                        <th>Status</th>
                        <th>Payment</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((order) => (
                        <tr key={order.id}>
                          <td>
                            <div className="admin-cell-primary">{order.product?.title || "Product"}</div>
                            <div className="admin-cell-secondary">{formatCurrency(order.totalAmount)}</div>
                          </td>
                          <td>
                            <div className="admin-cell-primary">{order.buyer?.name || "—"}</div>
                            <div className="admin-cell-secondary">{order.seller?.name || "—"}</div>
                          </td>
                          <td>{order.orderStatus}</td>
                          <td>{order.paymentStatus}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {view === "cashPending" && (
              <>
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Buyer / Seller</th>
                        <th>Status</th>
                        <th>Payment</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cashPendingOrders.map((order) => (
                        <tr key={order.id}>
                          <td>
                            <div className="admin-cell-primary">{order.product?.title || "Product"}</div>
                            <div className="admin-cell-secondary">{formatCurrency(order.totalAmount)}</div>
                          </td>
                          <td>
                            <div className="admin-cell-primary">{order.buyer?.name || "—"}</div>
                            <div className="admin-cell-secondary">{order.seller?.name || "—"}</div>
                          </td>
                          <td>{order.orderStatus}</td>
                          <td>{order.paymentStatus}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {cashPendingOrders.length === 0 && <p className="profile-note">No cash/pending-related orders found.</p>}
              </>
            )}

            {view === "messages" && stats && (
              <div className="admin-detail-note-card">
                <div className="admin-detail-summary">
                  <span className="admin-panel-count">Total {stats.messages.total}</span>
                  <span className="admin-panel-count">Unread {stats.messages.unread}</span>
                </div>
              </div>
            )}

            {view === "notifications" && stats && (
              <div className="admin-detail-note-card">
                <div className="admin-detail-summary">
                  <span className="admin-panel-count">Total {stats.notifications.total}</span>
                  <span className="admin-panel-count">Unread {stats.notifications.unread}</span>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}

export default AdminDashboard;