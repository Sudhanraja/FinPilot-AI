// Profile page — FinPilot AI
//
// Shows the authenticated user's account details (from AuthContext, which is
// populated by GET /auth/me). Includes a logout action. Read-only for now —
// editing can be added later once a backend update endpoint exists.

import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import PageHeader from "../components/PageHeader";
import api from "../services/api";

// Reject files above ~2 MB before we even read them — the backend caps the
// stored data URL, and large images bloat the request.
const MAX_FILE_BYTES = 2 * 1024 * 1024;

function Profile() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();

  // Hidden file input, triggered by clicking the avatar.
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  // --- Edit mode for name / email / phone ---
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ fullName: "", email: "", phone: "" });
  const [success, setSuccess] = useState("");

  // --- OTP verification (for email / phone changes) ---
  // otpStage: false = normal edit form, true = awaiting OTP entry.
  const [otpStage, setOtpStage] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [devOtp, setDevOtp] = useState(""); // dev-mode hint only.

  // Enter edit mode, seeding the form from the current user.
  const startEdit = () => {
    setError("");
    setSuccess("");
    setForm({
      fullName: user?.fullName || "",
      email: user?.email || "",
      phone: user?.phone || "",
    });
    setEditing(true);
    setOtpStage(false);
    setOtpCode("");
    setDevOtp("");
  };

  const cancelEdit = () => {
    setEditing(false);
    setOtpStage(false);
    setOtpCode("");
    setDevOtp("");
    setError("");
  };

  const handleField = (e) => {
    const { name, value } = e.target;
    // Phone: allow digits only, capped at 10.
    const next =
      name === "phone" ? value.replace(/\D/g, "").slice(0, 10) : value;
    setForm((prev) => ({ ...prev, [name]: next }));
  };

  // Apply a returned user object to global auth state.
  const applyUser = (u) => {
    updateUser({ fullName: u.fullName, email: u.email, phone: u.phone });
  };

  // Step 1: submit the edited details. Name-only changes save immediately;
  // email/phone changes return otpRequired and move us to the OTP step.
  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const fullName = form.fullName.trim();
    const email = form.email.trim();
    const phone = form.phone.trim();

    if (!fullName || !email || !phone) {
      setError("Name, email, and phone are all required.");
      return;
    }
    if (phone.length !== 10) {
      setError("Phone number must be exactly 10 digits.");
      return;
    }

    setSaving(true);
    try {
      const res = await api.patch("/auth/me", { fullName, email, phone });
      if (res.data.otpRequired) {
        // Email/phone change — move to OTP entry.
        setDevOtp(res.data.devOtp || "");
        setOtpStage(true);
      } else {
        // Applied immediately (name only / no change).
        if (res.data.user) applyUser(res.data.user);
        setEditing(false);
        setSuccess(res.data.message || "Profile updated successfully.");
      }
    } catch (err) {
      setError(
        err?.response?.data?.detail || "Could not save. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // Step 2: confirm the OTP and finalize the email/phone change.
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError("");

    const code = otpCode.trim();
    if (!code) {
      setError("Please enter the OTP.");
      return;
    }

    setSaving(true);
    try {
      const res = await api.post("/auth/me/verify-otp", { otp: code });
      applyUser(res.data);
      setEditing(false);
      setOtpStage(false);
      setOtpCode("");
      setDevOtp("");
      setSuccess("Profile updated successfully.");
    } catch (err) {
      setError(
        err?.response?.data?.detail || "Verification failed. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // Clear the session and go back to login.
  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  // Read the chosen image as a base64 data URL and save it to the backend.
  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    // Reset the input so picking the same file again still fires onChange.
    e.target.value = "";
    if (!file) return;

    setError("");

    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("Image is too large. Please choose one under 2 MB.");
      return;
    }

    // FileReader → data URL.
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    }).catch(() => null);

    if (!dataUrl) {
      setError("Could not read that image. Please try another.");
      return;
    }

    setUploading(true);
    try {
      const res = await api.patch("/auth/me/avatar", { avatarUrl: dataUrl });
      // Update global auth state so the top-bar avatar refreshes instantly.
      updateUser({ avatarUrl: res.data.avatarUrl });
    } catch (err) {
      setError(
        err?.response?.data?.detail || "Upload failed. Please try again."
      );
    } finally {
      setUploading(false);
    }
  };

  // First letter of the name for the avatar fallback.
  const initial = (user?.fullName || "U").charAt(0).toUpperCase();

  return (
    <div className="page page-narrow">
      {/* Scoped styles keep other files untouched. */}
      <style>{`
        .profile-card { background: #fff; border: 1px solid #e5e7eb; border-radius: 18px;
          padding: 28px; box-shadow: 0 8px 24px rgba(17,24,39,0.05); }

        /* Edit button — lives in the page header, aligned with the title. */
        .profile-edit-btn { display: inline-flex; align-items: center; gap: 6px;
          padding: 9px 16px; border: 1px solid #e5e7eb; border-radius: 10px;
          background: #fff; color: #374151; font-family: inherit;
          font-size: 0.85rem; font-weight: 600; cursor: pointer; transition: all 0.15s ease; }
        .profile-edit-btn:hover { background: #f9fafb; border-color: #d1d5db; }

        /* Success banner. */
        .profile-success { background: #ecfdf5; color: #059669;
          border: 1px solid rgba(16,185,129,0.3); border-radius: 12px;
          padding: 12px 16px; font-size: 0.9rem; font-weight: 500; }

        /* OTP verification box. */
        .profile-otp { margin-top: 20px; padding: 20px; border: 1px solid #e5e7eb;
          border-radius: 14px; background: #f9fafb; }
        .profile-otp h3 { font-size: 1rem; font-weight: 700; margin-bottom: 4px; }
        .profile-otp p { color: #6b7280; font-size: 0.85rem; margin-bottom: 14px; }
        .profile-otp-dev { color: #059669; font-weight: 600; }
        .profile-otp-input { width: 100%; padding: 12px 14px; border: 1px solid #d1d5db;
          border-radius: 10px; font-family: inherit; font-size: 1.1rem; letter-spacing: 0.3em;
          text-align: center; color: #111827; }
        .profile-otp-input:focus { outline: none; border-color: #10b981;
          box-shadow: 0 0 0 3px rgba(16,185,129,0.15); }

        .profile-input { width: 55%; padding: 8px 12px; border: 1px solid #d1d5db;
          border-radius: 8px; font-family: inherit; font-size: 0.9rem; color: #111827;
          text-align: right; }
        .profile-input:focus { outline: none; border-color: #10b981;
          box-shadow: 0 0 0 3px rgba(16,185,129,0.15); }

        .profile-edit-actions { display: flex; gap: 10px; margin-top: 18px; }
        .profile-save { padding: 10px 22px; border: none; border-radius: 10px;
          background: linear-gradient(135deg,#10b981,#059669); color: #fff; font-family: inherit;
          font-weight: 600; cursor: pointer; transition: opacity 0.15s ease; }
        .profile-save:disabled { opacity: 0.6; cursor: default; }
        .profile-cancel { padding: 10px 22px; border: 1px solid #e5e7eb; border-radius: 10px;
          background: #fff; color: #374151; font-family: inherit; font-weight: 600; cursor: pointer; }
        .profile-cancel:hover { background: #f9fafb; }

        .profile-top { display: flex; align-items: center; gap: 18px; padding-bottom: 22px;
          border-bottom: 1px solid #f3f4f6; margin-bottom: 22px; }
        .profile-avatar { position: relative; width: 72px; height: 72px; border-radius: 50%;
          background: linear-gradient(135deg,#10b981,#059669); color: #fff;
          display: flex; align-items: center; justify-content: center;
          font-size: 1.8rem; font-weight: 700; box-shadow: 0 8px 20px rgba(16,185,129,0.3);
          overflow: hidden; border: none; padding: 0; cursor: pointer; font-family: inherit; }
        .profile-avatar img { width: 100%; height: 100%; object-fit: cover; }
        /* "Change photo" overlay on hover. */
        .profile-avatar-edit { position: absolute; inset: 0; display: flex; align-items: center;
          justify-content: center; background: rgba(0,0,0,0.45); color: #fff; font-size: 0.62rem;
          font-weight: 600; text-transform: uppercase; letter-spacing: 0.03em; opacity: 0;
          transition: opacity 0.15s ease; }
        .profile-avatar:hover .profile-avatar-edit,
        .profile-avatar:focus-visible .profile-avatar-edit { opacity: 1; }
        .profile-avatar:disabled { cursor: default; }
        .profile-error { color: #ef4444; font-size: 0.85rem; margin-top: 8px; }
        .profile-identity { flex: 1; }
        .profile-name { font-size: 1.3rem; font-weight: 700; }
        .profile-email { color: #6b7280; font-size: 0.9rem; }

        .profile-rows { display: flex; flex-direction: column; gap: 4px; }
        .profile-row { display: flex; justify-content: space-between; align-items: center;
          padding: 14px 4px; border-bottom: 1px solid #f3f4f6; }
        .profile-row:last-child { border-bottom: none; }
        .profile-label { color: #6b7280; font-size: 0.9rem; }
        .req { color: #ef4444; margin-left: 2px; }
        .profile-value { font-weight: 600; color: #111827; }

        .profile-actions { margin-top: 8px; }
        .profile-logout { padding: 12px 24px; border: none; border-radius: 12px;
          background: rgba(239,68,68,0.1); color: #ef4444; font-family: inherit; font-weight: 600;
          cursor: pointer; transition: background 0.2s ease; }
        .profile-logout:hover { background: rgba(239,68,68,0.2); }
      `}</style>

      {/* Header */}
      <PageHeader title="My Profile" subtitle="Your account details." />

      {/* Success banner */}
      {success && <div className="profile-success">{success}</div>}

      {/* Profile card */}
      <div className="profile-card">
        {/* Avatar + name. Click the avatar to change the profile picture. */}
        <div className="profile-top">
          <button
            type="button"
            className="profile-avatar"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            aria-label="Change profile picture"
          >
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt="Profile" />
            ) : (
              initial
            )}
            <span className="profile-avatar-edit">
              {uploading ? "…" : "Change"}
            </span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            style={{ display: "none" }}
          />
          <div className="profile-identity">
            <div className="profile-name">{user?.fullName || "—"}</div>
            <div className="profile-email">{user?.email || "—"}</div>
          </div>

          {/* Edit toggle — opposite the photo (only when not editing). */}
          {!editing && (
            <button
              type="button"
              className="profile-edit-btn"
              onClick={startEdit}
              aria-label="Edit profile details"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
                   stroke="currentColor" strokeWidth="2" strokeLinecap="round"
                   strokeLinejoin="round">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
              </svg>
              Edit
            </button>
          )}
        </div>

        {error && <div className="profile-error">{error}</div>}

        {/* Detail rows — read-only spans, or inputs while editing. Fields
            lock once we move to the OTP step so the confirmed values match. */}
        <form onSubmit={handleSave}>
          <div className="profile-rows">
            <div className="profile-row">
              <span className="profile-label">
                Full Name{editing && <span className="req">*</span>}
              </span>
              {editing ? (
                <input
                  className="profile-input"
                  name="fullName"
                  value={form.fullName}
                  onChange={handleField}
                  placeholder="Full name"
                  disabled={otpStage}
                />
              ) : (
                <span className="profile-value">{user?.fullName || "—"}</span>
              )}
            </div>
            <div className="profile-row">
              <span className="profile-label">
                Email Address{editing && <span className="req">*</span>}
              </span>
              {editing ? (
                <input
                  className="profile-input"
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleField}
                  placeholder="Email address"
                  disabled={otpStage}
                />
              ) : (
                <span className="profile-value">{user?.email || "—"}</span>
              )}
            </div>
            <div className="profile-row">
              <span className="profile-label">
                Phone Number{editing && <span className="req">*</span>}
              </span>
              {editing ? (
                <input
                  className="profile-input"
                  name="phone"
                  value={form.phone}
                  onChange={handleField}
                  placeholder="10-digit phone number"
                  inputMode="numeric"
                  maxLength={10}
                  disabled={otpStage}
                />
              ) : (
                <span className="profile-value">{user?.phone || "—"}</span>
              )}
            </div>
          </div>

          {/* Save / Cancel — edit mode, before the OTP step. */}
          {editing && !otpStage && (
            <div className="profile-edit-actions">
              <button className="profile-save" type="submit" disabled={saving}>
                {saving ? "Saving…" : "Save Changes"}
              </button>
              <button
                className="profile-cancel"
                type="button"
                onClick={cancelEdit}
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          )}
        </form>

        {/* OTP step — shown when an email/phone change needs verification. */}
        {editing && otpStage && (
          <form className="profile-otp" onSubmit={handleVerifyOtp}>
            <h3>Verify it's you</h3>
            <p>
              Enter the 6-digit OTP to confirm your email/phone change.
              {devOtp && (
                <>
                  {" "}
                  <span className="profile-otp-dev">(Dev OTP: {devOtp})</span>
                </>
              )}
            </p>
            <input
              className="profile-otp-input"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              placeholder="••••••"
              inputMode="numeric"
              maxLength={6}
              autoFocus
            />
            <div className="profile-edit-actions">
              <button className="profile-save" type="submit" disabled={saving}>
                {saving ? "Verifying…" : "Verify & Update"}
              </button>
              <button
                className="profile-cancel"
                type="button"
                onClick={cancelEdit}
                disabled={saving}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Logout */}
      <div className="profile-actions">
        <button className="profile-logout" onClick={handleLogout}>
          Logout
        </button>
      </div>
    </div>
  );
}

export default Profile;
