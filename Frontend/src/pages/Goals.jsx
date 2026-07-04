// Goals page — FinPilot AI (Phase 5)
//
// Full CRUD UI for the authenticated user's financial goals. All API
// communication goes through goalService.js (never Axios directly). Each
// goal card shows a REAL progress bar (savedAmount / targetAmount), capped
// at 100%, with a "Goal Achieved" badge once complete. Includes an add/edit
// form, loading indicator, empty state, and green/red alerts. The list
// refreshes automatically after every operation.

import { useState, useEffect } from "react";
import {
  getGoals,
  createGoal,
  updateGoal,
  deleteGoal,
} from "../services/goalService";
import "../styles/feature.css";

// Blank form template (also used to reset after submit).
const EMPTY_FORM = {
  goalName: "",
  targetAmount: "",
  savedAmount: "",
  targetDate: "",
};

function Goals() {
  // --- State ---
  const [goals, setGoals] = useState([]);               // records from the backend
  const [form, setForm] = useState(EMPTY_FORM);         // add/edit form values
  const [editingId, setEditingId] = useState(null);     // null = adding, else editing this id
  const [loading, setLoading] = useState(true);         // list/API loading flag
  const [error, setError] = useState("");               // red alert text
  const [successMessage, setSuccessMessage] = useState(""); // green alert text
  const [fieldErrors, setFieldErrors] = useState({});   // per-field validation messages

  // --- Load all goals from the backend ---
  const loadGoals = async () => {
    setLoading(true);
    try {
      const data = await getGoals();
      setGoals(data);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load goals.");
    } finally {
      setLoading(false);
    }
  };

  // Load once when the page mounts.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadGoals();
  }, []);

  // Auto-dismiss the success message after 1.5s.
  useEffect(() => {
    if (!successMessage) return;
    const timer = setTimeout(() => setSuccessMessage(""), 1500);
    return () => clearTimeout(timer);
  }, [successMessage]);

  // --- Form field change handler ---
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    // Clear this field's error as soon as the user edits it.
    setFieldErrors((prev) => {
      if (!prev[name]) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
  };

  // Reset the form back to "add" mode.
  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setFieldErrors({});
  };

  // --- Save (create or update) ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    // Per-field required checks — shown inline under each field.
    const errors = {};
    if (!form.goalName.trim()) errors.goalName = "Goal name is required.";
    if (!form.targetAmount) errors.targetAmount = "Target amount is required.";
    if (!form.targetDate) errors.targetDate = "Target date is required.";
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    // Payload with camelCase keys (matches the Goal backend schema).
    const payload = {
      goalName: form.goalName,
      targetAmount: Number(form.targetAmount),
      savedAmount: Number(form.savedAmount) || 0,
      targetDate: form.targetDate,
    };

    setLoading(true);
    try {
      if (editingId) {
        // Update an existing goal.
        await updateGoal(editingId, payload);
        setSuccessMessage("Goal updated successfully.");
      } else {
        // Create a new goal.
        await createGoal(payload);
        setSuccessMessage("Goal added successfully.");
      }
      resetForm();
      await loadGoals(); // auto-refresh the list
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to save goal.");
      setLoading(false); // loadGoals() would normally clear this
    }
  };

  // --- Load a record into the form for editing ---
  const handleEdit = (item) => {
    setEditingId(item.id);
    setForm({
      goalName: item.goalName,
      targetAmount: item.targetAmount,
      savedAmount: item.savedAmount,
      targetDate: item.targetDate,
    });
    setError("");
    setSuccessMessage("");
    setFieldErrors({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // --- Delete a record ---
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this goal?")) return;
    setError("");
    setSuccessMessage("");
    try {
      await deleteGoal(id);
      setSuccessMessage("Goal deleted.");
      if (editingId === id) resetForm(); // clear form if it held this row
      await loadGoals(); // auto-refresh
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to delete goal.");
    }
  };

  return (
    <div className="feature">
      {/* Self-contained progress-bar styles (keeps other files untouched). */}
      <style>{`
        .goal-progress-wrap { margin: 4px 0 8px; }
        .goal-progress-track {
          height: 10px;
          background: #e5e7eb;
          border-radius: 999px;
          overflow: hidden;
        }
        .goal-progress-fill {
          height: 100%;
          border-radius: 999px;
          background: linear-gradient(90deg, #10b981, #059669);
          transition: width 0.6s ease;
        }
        .goal-progress-fill.done {
          background: linear-gradient(90deg, #059669, #047857);
        }
        .goal-progress-meta {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 0.8rem;
          margin-top: 6px;
          color: #6b7280;
        }
        .goal-progress-pct { font-weight: 700; color: #059669; }
        .goal-achieved { color: #059669; font-weight: 700; font-size: 0.82rem; }
        .goal-amounts { display: flex; gap: 14px; flex-wrap: wrap; font-size: 0.85rem; }
        .goal-amounts .lbl { color: #6b7280; }
      `}</style>

      {/* Header */}
      <div className="feature-head">
        <div>
          <h1>Financial Goals</h1>
          <p className="feature-sub">Set targets and track your progress.</p>
        </div>
      </div>

      {/* Alerts */}
      {error && <div className="feature-banner error">{error}</div>}
      {successMessage && <div className="feature-banner success">{successMessage}</div>}

      {/* Add / Edit form */}
      <form className="feature-form" onSubmit={handleSubmit}>
        <h3>{editingId ? "Edit Goal" : "Add Goal"}</h3>
        <div className="feature-form-grid">
          {/* Goal name */}
          <div className="feature-field">
            <label>Goal Name <span className="req">*</span></label>
            <input name="goalName" value={form.goalName}
                   onChange={handleChange} placeholder="Buy Laptop" />
            {fieldErrors.goalName && (
              <span className="feature-field-error">{fieldErrors.goalName}</span>
            )}
          </div>

          {/* Target amount */}
          <div className="feature-field">
            <label>Target Amount (₹) <span className="req">*</span></label>
            <input name="targetAmount" type="number" min="0" value={form.targetAmount}
                   onChange={handleChange} placeholder="80000" />
            {fieldErrors.targetAmount && (
              <span className="feature-field-error">{fieldErrors.targetAmount}</span>
            )}
          </div>

          {/* Saved amount */}
          <div className="feature-field">
            <label>Saved Amount (₹)</label>
            <input name="savedAmount" type="number" min="0" value={form.savedAmount}
                   onChange={handleChange} placeholder="25000" />
          </div>

          {/* Target date */}
          <div className="feature-field">
            <label>Target Date <span className="req">*</span></label>
            <input name="targetDate" type="date" value={form.targetDate}
                   onChange={handleChange} />
            {fieldErrors.targetDate && (
              <span className="feature-field-error">{fieldErrors.targetDate}</span>
            )}
          </div>
        </div>

        <div className="feature-form-actions">
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? "Saving..." : editingId ? "Update Goal" : "Save Goal"}
          </button>
          {editingId && (
            <button type="button" className="btn-ghost" onClick={resetForm}>
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Goal cards */}
      <div className="feature-list">
        <h3>Your Goals</h3>

        {loading ? (
          <p className="feature-loading">Loading goals...</p>
        ) : goals.length === 0 ? (
          <div className="feature-empty">
            <p>No goals found.</p>
            <p>Create your first financial goal.</p>
          </div>
        ) : (
          // Responsive card grid.
          <div className="card-grid">
            {goals.map((item) => {
              // --- Progress calculation (never exceeds 100%) ---
              const target = item.targetAmount || 0;
              const saved = item.savedAmount || 0;
              const rawPercent = target > 0 ? (saved / target) * 100 : 0;
              const percent = Math.min(rawPercent, 100);     // cap at 100
              const isComplete = saved >= target && target > 0;
              const remaining = Math.max(target - saved, 0);

              return (
                <div className="record-card" key={item.id}>
                  <span className="record-tag">{item.goalName}</span>

                  {/* Target / Saved / Remaining */}
                  <div className="goal-amounts">
                    <span><span className="lbl">Target</span> ₹{target.toLocaleString("en-IN")}</span>
                    <span><span className="lbl">Saved</span> ₹{saved.toLocaleString("en-IN")}</span>
                    <span><span className="lbl">Remaining</span> ₹{remaining.toLocaleString("en-IN")}</span>
                  </div>

                  {/* Real progress bar */}
                  <div className="goal-progress-wrap">
                    <div className="goal-progress-track">
                      <div
                        className={`goal-progress-fill ${isComplete ? "done" : ""}`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <div className="goal-progress-meta">
                      <span className="goal-progress-pct">{Math.round(percent)}%</span>
                      {isComplete && <span className="goal-achieved">🎉 Goal Achieved</span>}
                    </div>
                  </div>

                  <p className="record-date">Target Date: {item.targetDate}</p>

                  <div className="record-actions">
                    <button className="btn-edit" onClick={() => handleEdit(item)}>Edit</button>
                    <button className="btn-delete" onClick={() => handleDelete(item.id)}>Delete</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default Goals;
