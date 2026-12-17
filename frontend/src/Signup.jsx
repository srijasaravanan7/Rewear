
import { useState } from "react";
import { Link } from "react-router-dom";
import "./signup.css";
import { API_URL } from "./api";

function Signup({ onSwitchToLogin }) {
  const [loading, setLoading] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const form = e.currentTarget;

    const name = form.name.value.trim();
    const email = form.email.value.trim();
    const phone = form.phone.value.trim();
    const password = form.password.value;
    const confirmPassword = form.confirmPassword.value;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      alert("Please enter a valid email address.");
      return;
    }

    if (!/^[0-9]{10}$/.test(phone)) {
      alert("Phone number must be exactly 10 digits.");
      return;
    }

    if (password.length < 6) {
      alert("Password must be at least 6 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      alert("Passwords do not match!");
      return;
    }

    if (!termsAccepted) {
      alert("Please accept the Terms and Conditions and Privacy Policy.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/auth/signup`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            name,
            email,
            phone,
            password,
            termsAccepted
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Signup failed");
        return;
      }

      alert("Account created successfully! Please login.");
      form.reset();
      setTermsAccepted(false);

      if (onSwitchToLogin) {
        onSwitchToLogin();
      }

    } catch (error) {
      alert("Unable to connect to server. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="signup-page">
      <div className="signup-left">
        <h1 className="signup-logo">
          ReWear<span>.</span>
        </h1>

        <div className="signup-welcome">
          <p className="signup-tag">JOIN THE REWEAR COMMUNITY</p>

          <h1>
            A Better Way
            <br />
            <span>To Shop & Share.</span>
          </h1>

          <p>
            Create your account and discover a world
            of pre-loved products. Buy, sell and reuse
            things that deserve another life.
          </p>
        </div>

        <p className="signup-footer">
          Buy • Sell • Reuse • Repeat
        </p>
      </div>

      <div className="signup-right">
        <div className="signup-card">
          <h2>Create Account</h2>

          <p className="signup-subtitle">
            Join ReWear and start your journey!
          </p>

          <form onSubmit={handleSubmit}>
            <label>Full Name</label>
            <input
              type="text"
              name="name"
              placeholder="Enter your full name"
              required
            />

            <label>Email Address</label>
            <input
              type="email"
              name="email"
              placeholder="Enter your email address"
              required
            />

            <label>Phone Number</label>
            <input
              type="tel"
              name="phone"
              placeholder="Enter your phone number"
              required
            />

            <label>Password</label>
            <input
              type="password"
              name="password"
              placeholder="Create a password"
              minLength={6}
              autoComplete="new-password"
              required
            />

            <label>Confirm Password</label>
            <input
              type="password"
              name="confirmPassword"
              placeholder="Confirm your password"
              minLength={6}
              autoComplete="new-password"
              required
            />

            <label className="signup-terms-check">
              <input
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                required
              />
              <span>
                I agree to the{" "}
                <Link to="/terms" target="_blank" rel="noreferrer">
                  Terms &amp; Conditions
                </Link>{" "}
                and{" "}
                <Link to="/privacy" target="_blank" rel="noreferrer">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>

            <button
              type="submit"
              className="create-btn"
              disabled={loading}
            >
              {loading ? "Creating Account..." : "Create Account"}
            </button>
          </form>

          <p className="existing-account">
            Already have an account?{" "}
            <a
              href="#login"
              onClick={(e) => {
                e.preventDefault();
                onSwitchToLogin();
              }}
            >
              Sign In
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Signup;
