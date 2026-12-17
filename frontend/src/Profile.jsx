import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API_URL = "http://localhost:5000/api";

function formatDate(value) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

function getInitials(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  return parts.slice(0, 2).map((part) => part[0].toUpperCase()).join("");
}

function Profile({ onLogout, currentUser }) {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProfile = async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/signin");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/auth/profile`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load your profile");
      }

      setUser(data.user || null);
    } catch (err) {
      setError(err.message || "Unable to load your profile");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) {
    return (
      <main className="profile-page">
        <div className="profile-container">
          <div className="orders-state">Loading your profile...</div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="profile-page">
        <div className="profile-container">
          <div className="orders-state orders-error">
            <p>{error}</p>
            <button type="button" className="profile-button" onClick={loadProfile}>
              Try Again
            </button>
          </div>
        </div>
      </main>
    );
  }

  const roleLabel = currentUser?.role === "admin" ? "Admin" : "Member";

  return (
    <main className="profile-page">
      <div className="profile-container profile-simple">
        <section className="profile-card profile-hero-card profile-hero-simple">
          <div className="profile-identity">
            <div className="profile-avatar" aria-hidden="true">
              {getInitials(user?.name)}
            </div>

            <div className="profile-copy">
              <p className="orders-kicker">Account details</p>
              <h1>{user?.name || "ReWear member"}</h1>
              <p className="profile-subtitle">Your personal account information.</p>
              <div className="profile-badges">
                <span className="profile-badge">{roleLabel}</span>
              </div>
            </div>
          </div>

          <div className="profile-actions">
            <button
              type="button"
              className="profile-button profile-button-logout"
              onClick={() => {
                onLogout();
                navigate("/");
              }}
            >
              Log out
            </button>
          </div>
        </section>

        <section className="profile-card profile-details-card">
          <h2>Account details</h2>
          <div className="profile-detail-list">
            <div className="profile-detail-row">
              <span>Name</span>
              <strong>{user?.name || "—"}</strong>
            </div>
            <div className="profile-detail-row profile-detail-row--email">
              <span>Email</span>
              <strong className="profile-email-value">{user?.email || "—"}</strong>
            </div>
            <div className="profile-detail-row">
              <span>Phone</span>
              <strong>{user?.phone || "—"}</strong>
            </div>
            <div className="profile-detail-row">
              <span>Account role</span>
              <strong>{roleLabel}</strong>
            </div>
            <div className="profile-detail-row">
              <span>Account created</span>
              <strong>{formatDate(user?.createdAt)}</strong>
            </div>
          </div>
          <p className="profile-note">Your email address is used for account access and password reset.</p>
        </section>
      </div>
    </main>
  );
}

export default Profile;
