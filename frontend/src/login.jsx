import { useState } from "react";
import "./login.css";

const API_URL = "http://localhost:5000/api";

function Login({ onSwitchToSignup, onLogin }) {
  const [showForgot, setShowForgot] = useState(false);
  const [forgotStep, setForgotStep] = useState("email");
  const [forgotEmail, setForgotEmail] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [forgotNotice, setForgotNotice] = useState("");
  const [forgotSuccess, setForgotSuccess] = useState("");
  const [forgotError, setForgotError] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    const form=e.currentTarget;
    const email = e.currentTarget.email.value.trim();
    const password = e.currentTarget.password.value;

    if (!email || !password) {
      alert("Please enter email and password.");
      return;
    }
    form.reset();
    onLogin(email, password);
  };

  const resetForgotState = () => {
    setForgotStep("email");
    setForgotEmail("");
    setResetCode("");
    setNewPassword("");
    setConfirmNewPassword("");
    setForgotNotice("");
    setForgotSuccess("");
    setForgotError("");
    setForgotLoading(false);
  };

  const handleForgotPassword = () => {
    resetForgotState();
    setShowForgot(true);
  };

  const closeForgot = () => {
    setShowForgot(false);
    resetForgotState();
  };

  const handleSendResetCode = async (e) => {
    e.preventDefault();
    setForgotError("");

    try {
      setForgotLoading(true);

      const response = await fetch(`${API_URL}/auth/forgot-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email: forgotEmail.trim() })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to send reset code");
      }

      setForgotEmail(forgotEmail.trim().toLowerCase());
      setForgotNotice(
        data.message ||
          "If an account exists with that email address, a password reset code has been sent."
      );
      setForgotStep("reset");

    } catch (error) {
      setForgotError(error.message || "Unable to send reset code");
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setForgotError("");

    if (newPassword !== confirmNewPassword) {
      setForgotError("Passwords do not match.");
      return;
    }

    try {
      setForgotLoading(true);

      const response = await fetch(`${API_URL}/auth/reset-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email: forgotEmail,
          code: resetCode.trim(),
          newPassword,
          confirmPassword: confirmNewPassword
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to reset password");
      }

      setForgotNotice("");
      setForgotSuccess(
        "Password reset successfully. You can now sign in with your new password."
      );

    } catch (error) {
      setForgotError(error.message || "Unable to reset password");
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-left">
        <div className="login-logo">
          ReWear<span>.</span>
        </div>

        <div className="welcome-text">
          <p className="welcome-tag">WELCOME TO REWEAR</p>

          <h1>
            Give Things
            <br />
            A Second Life.
          </h1>

          <p>
            Buy, sell and discover pre-loved products.
            Make sustainable living your everyday choice.
          </p>
        </div>

        <div className="login-footer">
          Buy • Sell • Reuse • Repeat
        </div>
      </div>

      <div className="login-right">
        <div className="login-card">
          <h2>Welcome Back!</h2>

          <p className="login-subtitle">
            Sign in to continue to ReWear
          </p>

          <form onSubmit={handleSubmit}autoComplete="on">
            <label htmlFor="login-email">Email Address</label>
            <input
              type="email"
              id="login-email"
              name="email"
              placeholder="Enter your email address"
              autoComplete="email"
              required
            />

            <label htmlFor="login-password">Password</label>
            <input
              type="password"
              id="login-password"
              name="password"
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />

            <div className="forgot-password">
              <button
                type="button"
                onClick={handleForgotPassword}
              >
                Forgot Password?
              </button>
            </div>

            <button type="submit" className="sign-in-btn">
              Sign In
            </button>
          </form>

          <div className="login-divider">OR</div>

          <p className="signup-text">
            Don't have an account?{" "}
            <a
              href="/signup"
              onClick={(e) => {
                e.preventDefault();
                onSwitchToSignup();
              }}
            >
              Create Account
            </a>
          </p>

          <p className="terms">
            By continuing, you agree to our Terms & Privacy Policy
          </p>
        </div>
      </div>

      {showForgot && (
        <div
          className="forgot-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              closeForgot();
            }
          }}
        >
          <div className="forgot-modal" role="dialog" aria-modal="true">
            <button
              type="button"
              className="forgot-close"
              onClick={closeForgot}
              aria-label="Close"
            >
              ×
            </button>

            {forgotSuccess ? (
              <div>
                <h3>Password Reset</h3>
                <p className="forgot-notice">{forgotSuccess}</p>

                <button
                  type="button"
                  className="forgot-submit"
                  onClick={closeForgot}
                >
                  Sign In
                </button>
              </div>
            ) : forgotStep === "email" ? (
              <form onSubmit={handleSendResetCode}>
                <h3>Forgot Password?</h3>

                <p className="forgot-text">
                  Enter your registered email address. If an account exists,
                  we'll email a secure reset code that expires in 15 minutes.
                </p>

                <label htmlFor="forgot-email">Email Address</label>
                <input
                  id="forgot-email"
                  type="email"
                  placeholder="Enter your email address"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  autoComplete="email"
                  required
                />

                {forgotError && (
                  <p className="forgot-error">{forgotError}</p>
                )}

                <button
                  type="submit"
                  className="forgot-submit"
                  disabled={forgotLoading}
                >
                  {forgotLoading ? "Sending..." : "Send Reset Code"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword}>
                <h3>Reset Password</h3>

                <p className="forgot-text">
                  Enter the reset code sent to <strong>{forgotEmail}</strong>{" "}
                  and choose a new password.
                </p>

                {forgotNotice && (
                  <p className="forgot-notice">{forgotNotice}</p>
                )}

                <label htmlFor="reset-code">Reset Code</label>
                <input
                  id="reset-code"
                  type="text"
                  inputMode="numeric"
                  placeholder="Enter 6-digit code"
                  value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  maxLength={6}
                  required
                />

                <label htmlFor="new-password">New Password</label>
                <input
                  id="new-password"
                  type="password"
                  placeholder="Enter new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  minLength={8}
                  autoComplete="new-password"
                  required
                />

                <label htmlFor="confirm-new-password">Confirm New Password</label>
                <input
                  id="confirm-new-password"
                  type="password"
                  placeholder="Confirm new password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  minLength={8}
                  autoComplete="new-password"
                  required
                />

                {forgotError && (
                  <p className="forgot-error">{forgotError}</p>
                )}

                <button
                  type="submit"
                  className="forgot-submit"
                  disabled={forgotLoading}
                >
                  {forgotLoading ? "Resetting..." : "Reset Password"}
                </button>

                <button
                  type="button"
                  className="forgot-back"
                  onClick={() => {
                    setForgotStep("email");
                    setForgotError("");
                  }}
                >
                  Use a different email address
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Login;
