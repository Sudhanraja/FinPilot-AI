// Register page — FinPilot AI
//
// Split-screen design matching the app's auth style: shared emerald branding
// panel (left) + "Create Your Account" card (right) with inline per-field
// validation. UI only — no backend, Axios, or JWT.

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthBranding from "../components/AuthBranding";
import api from "../services/api";
import "../styles/auth.css";

function Register() {
  // Controlled form state.
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    mobile: "",
    occupation: "",
    income: "",
    password: "",
    confirmPassword: "",
  });

  // Per-field error messages.
  const [errors, setErrors] = useState({});

  // Themed top-of-form banner: { type: "success" | "error", text }.
  const [banner, setBanner] = useState(null);

  // UI state + password visibility.
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Router navigation.
  const navigate = useNavigate();

  // Update a single field and clear its error as the user types.
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  // Frontend-only validation → returns an errors object.
  const validate = () => {
    const next = {};
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const mobileRe = /^\d{10}$/;

    if (!form.fullName.trim()) next.fullName = "Please enter your full name.";
    if (!form.email.trim()) next.email = "Email address is required.";
    else if (!emailRe.test(form.email)) next.email = "Enter a valid email address.";
    if (!mobileRe.test(form.mobile)) next.mobile = "Enter a valid 10-digit mobile number.";
    if (!form.occupation) next.occupation = "Please select your occupation.";
    if (form.income === "" || Number(form.income) < 0) next.income = "Enter your monthly income.";
    if (form.password.length < 8) next.password = "Password must be at least 8 characters.";
    if (!form.confirmPassword) next.confirmPassword = "Please confirm your password.";
    else if (form.confirmPassword !== form.password) next.confirmPassword = "Passwords do not match.";

    return next;
  };

  // Handle submit — validate, then register against the backend.
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Keep the existing validation: stop immediately if it fails.
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setBanner(null);
    setLoading(true);
    try {
      // Send the registration payload to the backend.
      await api.post("/auth/register", {
        full_name: form.fullName,
        email: form.email,
        phone: form.mobile,
        occupation: form.occupation,
        monthly_income: Number(form.income),
        password: form.password,
      });

      // Success → show a themed banner, then redirect to login.
      setBanner({
        type: "success",
        text: "Registration successful! Redirecting to login…",
      });
      setTimeout(() => navigate("/login"), 1400);
    } catch (error) {
      // --- Detailed debugging logs to pinpoint the backend error ---
      console.error("Registration error (full):", error);
      console.error("error.response:", error.response);
      console.error("error.response?.status:", error.response?.status);
      console.error("error.response?.data:", error.response?.data);
      console.error("error.message:", error.message);

      // Show the most specific message available, in priority order.
      const detail = error.response?.data?.detail;
      const message =
        (typeof detail === "string" && detail) ||
        error.message ||
        "Registration failed. Please try again.";
      setBanner({ type: "error", text: message });
    } finally {
      // Always clear the loading state.
      setLoading(false);
    }
  };

  // Small helper to render a field's inline error.
  const fieldError = (name) =>
    errors[name] ? <small className="auth-field-error">{errors[name]}</small> : null;

  return (
    <div className="auth-shell">
      {/* LEFT: shared branding panel (hidden on mobile) */}
      <AuthBranding />

      {/* RIGHT: register card */}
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

          <h1 className="auth-card-title">Create Your Account</h1>
          <p className="auth-card-subtitle">
            Join thousands of users managing their finances with AI.
          </p>

          {/* Themed success / error banner (replaces native alert popups). */}
          {banner && (
            <div className={`auth-banner ${banner.type}`} role="alert">
              {banner.type === "success" ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                     stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"
                     strokeLinejoin="round">
                  <path d="M20 6L9 17l-5-5" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                     stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"
                     strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 8v5M12 16h.01" />
                </svg>
              )}
              <span>{banner.text}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {/* Full Name */}
            <div className={`auth-group ${errors.fullName ? "invalid" : ""}`}>
              <label htmlFor="fullName">Full Name <span className="req">*</span></label>
              <input id="fullName" name="fullName" type="text"
                     placeholder="Enter your full name" value={form.fullName}
                     onChange={handleChange} autoComplete="name" />
              {fieldError("fullName")}
            </div>

            {/* Email */}
            <div className={`auth-group ${errors.email ? "invalid" : ""}`}>
              <label htmlFor="email">Email Address <span className="req">*</span></label>
              <input id="email" name="email" type="email"
                     placeholder="you@example.com" value={form.email}
                     onChange={handleChange} autoComplete="email" />
              {fieldError("email")}
            </div>

            {/* Mobile */}
            <div className={`auth-group ${errors.mobile ? "invalid" : ""}`}>
              <label htmlFor="mobile">Mobile Number <span className="req">*</span></label>
              <input id="mobile" name="mobile" type="tel" maxLength={10}
                     inputMode="numeric" placeholder="10-digit number"
                     value={form.mobile} onChange={handleChange} autoComplete="tel" />
              {fieldError("mobile")}
            </div>

            {/* Occupation + Monthly Income (two-up row) */}
            <div className="auth-row">
              <div className={`auth-group ${errors.occupation ? "invalid" : ""}`}>
                <label htmlFor="occupation">Occupation <span className="req">*</span></label>
                <select id="occupation" name="occupation"
                        value={form.occupation} onChange={handleChange}>
                  <option value="" disabled>Select…</option>
                  <option value="student">Student</option>
                  <option value="salaried">Salaried Employee</option>
                  <option value="self-employed">Self-Employed</option>
                  <option value="business">Business Owner</option>
                  <option value="freelancer">Freelancer</option>
                  <option value="other">Other</option>
                </select>
                {fieldError("occupation")}
              </div>

              <div className={`auth-group ${errors.income ? "invalid" : ""}`}>
                <label htmlFor="income">Monthly Income <span className="req">*</span></label>
                <input id="income" name="income" type="number" min="0"
                       placeholder="₹ 0" value={form.income} onChange={handleChange} />
                {fieldError("income")}
              </div>
            </div>

            {/* Password */}
            <div className={`auth-group ${errors.password ? "invalid" : ""}`}>
              <label htmlFor="password">Password <span className="req">*</span></label>
              <div className="auth-input">
                <input id="password" name="password" className="has-toggle"
                       type={showPassword ? "text" : "password"}
                       placeholder="Create a strong password" value={form.password}
                       onChange={handleChange} autoComplete="new-password" />
                <button type="button" className="auth-toggle"
                        onClick={() => setShowPassword((p) => !p)}
                        aria-label={showPassword ? "Hide password" : "Show password"}>
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              {fieldError("password")}
            </div>

            {/* Confirm Password */}
            <div className={`auth-group ${errors.confirmPassword ? "invalid" : ""}`}>
              <label htmlFor="confirmPassword">Confirm Password <span className="req">*</span></label>
              <div className="auth-input">
                <input id="confirmPassword" name="confirmPassword" className="has-toggle"
                       type={showConfirm ? "text" : "password"}
                       placeholder="Re-enter your password" value={form.confirmPassword}
                       onChange={handleChange} autoComplete="new-password" />
                <button type="button" className="auth-toggle"
                        onClick={() => setShowConfirm((p) => !p)}
                        aria-label={showConfirm ? "Hide password" : "Show password"}>
                  {showConfirm ? "Hide" : "Show"}
                </button>
              </div>
              {fieldError("confirmPassword")}
            </div>

            {/* Submit */}
            <button type="submit" className="auth-button" disabled={loading}>
              {loading ? "Creating Account..." : "Create Account"}
            </button>
          </form>

          {/* Switch to login */}
          <p className="auth-switch">
            Already have an account?{" "}
            <Link to="/login" className="auth-link">Login</Link>
          </p>
        </div>

        {/* Copyright notice */}
        <p className="auth-copyright">© 2026 Sudhanraja S</p>
      </div>
    </div>
  );
}

export default Register;
