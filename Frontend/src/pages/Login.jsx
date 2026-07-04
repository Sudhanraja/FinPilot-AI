// Login page — FinPilot AI
//
// Split-screen sign-in. Submits credentials to the backend (POST /auth/login),
// stores the returned token via AuthContext, and redirects to the dashboard.

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthBranding from "../components/AuthBranding";
import { useAuth } from "../context/useAuth";
import api from "../services/api";
import "../styles/auth.css";

function Login() {
  // Controlled form state.
  const [form, setForm] = useState({ email: "", password: "" });

  // Per-field errors, a form-level (API) error, and UI state.
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const navigate = useNavigate();
  const { login } = useAuth();

  // Update a field; clear its inline error and any prior API error.
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
    setApiError("");
  };

  // Frontend-only validation → returns an errors object.
  const validate = () => {
    const next = {};
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    if (!form.email.trim()) next.email = "Email address is required.";
    else if (!emailRe.test(form.email)) next.email = "Enter a valid email address.";
    if (!form.password) next.password = "Password is required.";

    return next;
  };

  // Handle submit — validate, then authenticate against the backend.
  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");

    // Stop on client-side validation errors.
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setLoading(true);
    try {
      // The backend's /auth/login uses OAuth2PasswordRequestForm, which
      // expects form-encoded `username` + `password` (not JSON). The user's
      // email is sent as the OAuth2 "username" field.
      const params = new URLSearchParams();
      params.append("username", form.email);
      params.append("password", form.password);

      const response = await api.post("/auth/login", params, {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      });

      // Persist the token via AuthContext, then go to the dashboard.
      const token = response.data.access_token;
      login(token);
      navigate("/dashboard");
    } catch (error) {
      // Show the backend's error detail (fallback to a generic message).
      setApiError(
        error.response?.data?.detail || "Login failed. Please try again."
      );
    } finally {
      // Always clear the loading state.
      setLoading(false);
    }
  };

  const fieldError = (name) =>
    errors[name] ? <small className="auth-field-error">{errors[name]}</small> : null;

  return (
    <div className="auth-shell">
      {/* LEFT: shared branding panel (hidden on mobile) */}
      <AuthBranding />

      {/* RIGHT: sign-in card */}
      <div className="auth-form-panel">
        <div className="auth-card">
          {/* Card logo */}
          <div className="auth-card-brand">
            <span className="mark" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none"
                   xmlns="http://www.w3.org/2000/svg">
                <path d="M2 12l19-9-9 19-2-8-8-2z" fill="#10B981" />
              </svg>
            </span>
            FinPilot <span className="accent">AI</span>
          </div>

          <h1 className="auth-card-title">Welcome</h1>
          <p className="auth-card-subtitle">
            Sign in to continue managing your finances with AI.
          </p>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {/* Email */}
            <div className={`auth-group ${errors.email ? "invalid" : ""}`}>
              <label htmlFor="email">Email Address <span className="req">*</span></label>
              <input id="email" name="email" type="email"
                     placeholder="you@example.com" value={form.email}
                     onChange={handleChange} autoComplete="email" />
              {fieldError("email")}
            </div>

            {/* Password */}
            <div className={`auth-group ${errors.password ? "invalid" : ""}`}>
              <label htmlFor="password">Password <span className="req">*</span></label>
              <div className="auth-input">
                <input id="password" name="password" className="has-toggle"
                       type={showPassword ? "text" : "password"}
                       placeholder="Enter your password" value={form.password}
                       onChange={handleChange} autoComplete="current-password" />
                <button type="button" className="auth-toggle"
                        onClick={() => setShowPassword((p) => !p)}
                        aria-label={showPassword ? "Hide password" : "Show password"}>
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              {fieldError("password")}
            </div>

            {/* Form-level API error (existing error message area/style) */}
            {apiError && <small className="auth-field-error">{apiError}</small>}

            {/* Submit — disabled while loading */}
            <button type="submit" className="auth-button" disabled={loading}>
              {loading ? "Signing in..." : "Login"}
            </button>
          </form>

          {/* Switch to register */}
          <p className="auth-switch">
            Don&apos;t have an account?{" "}
            <Link to="/register" className="auth-link">Register</Link>
          </p>
        </div>

        {/* Copyright notice */}
        <p className="auth-copyright">© 2026 Sudhanraja S</p>
      </div>
    </div>
  );
}

export default Login;
