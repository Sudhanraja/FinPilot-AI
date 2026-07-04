// Budget page — FinPilot AI (Phase 4)
//
// Full CRUD UI for the authenticated user's monthly budgets. All API
// communication goes through budgetService.js (never Axios directly).
// Includes an add/edit form, responsive budget cards, loading indicator,
// empty state, and green/red alert banners. The list refreshes automatically
// after every operation.

import { useState, useEffect } from "react";
import {
  getBudgets,
  createBudget,
  updateBudget,
  deleteBudget,
} from "../services/budgetService";
import "../styles/feature.css";

// Blank form template (also used to reset after submit).
const EMPTY_FORM = { category: "", limitAmount: "", month: "" };

// Format a "YYYY-MM" month as e.g. "July 2026". Non-matching (legacy
// free-text) values are returned unchanged.
const formatMonth = (value) => {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value || "");
  if (!m) return value || "—";
  const date = new Date(Number(m[1]), Number(m[2]) - 1, 1);
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
};

// Categories offered in the dropdown.
const CATEGORIES = [
  "Food",
  "Rent",
  "Transport",
  "Shopping",
  "Bills",
  "Healthcare",
  "Entertainment",
  "Other",
];

function Budget() {
  // --- State ---
  const [budgets, setBudgets] = useState([]);           // records from the backend
  const [form, setForm] = useState(EMPTY_FORM);         // add/edit form values
  const [editingId, setEditingId] = useState(null);     // null = adding, else editing this id
  const [loading, setLoading] = useState(true);         // list/API loading flag
  const [error, setError] = useState("");               // red alert text
  const [successMessage, setSuccessMessage] = useState(""); // green alert text
  const [fieldErrors, setFieldErrors] = useState({});   // per-field validation messages

  // --- Load all budgets from the backend ---
  const loadBudgets = async () => {
    setLoading(true);
    try {
      const data = await getBudgets();
      setBudgets(data);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load budgets.");
    } finally {
      setLoading(false);
    }
  };

  // Load once when the page mounts.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadBudgets();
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
    if (!form.category) errors.category = "Category is required.";
    if (!form.limitAmount) errors.limitAmount = "Budget amount is required.";
    if (!form.month.trim()) errors.month = "Month is required.";
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    // Payload with camelCase keys (matches the Budget backend schema).
    const payload = {
      category: form.category,
      limitAmount: Number(form.limitAmount),
      month: form.month,
    };

    setLoading(true);
    try {
      if (editingId) {
        // Update an existing budget.
        await updateBudget(editingId, payload);
        setSuccessMessage("Budget updated successfully.");
      } else {
        // Create a new budget.
        await createBudget(payload);
        setSuccessMessage("Budget added successfully.");
      }
      resetForm();
      await loadBudgets(); // auto-refresh the list
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to save budget.");
      setLoading(false); // loadBudgets() would normally clear this
    }
  };

  // --- Load a record into the form for editing ---
  const handleEdit = (item) => {
    setEditingId(item.id);
    setForm({
      category: item.category,
      limitAmount: item.limitAmount,
      month: item.month,
    });
    setError("");
    setSuccessMessage("");
    setFieldErrors({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // --- Delete a record ---
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this budget?")) return;
    setError("");
    setSuccessMessage("");
    try {
      await deleteBudget(id);
      setSuccessMessage("Budget deleted.");
      if (editingId === id) resetForm(); // clear form if it held this row
      await loadBudgets(); // auto-refresh
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to delete budget.");
    }
  };

  return (
    <div className="feature">
      {/* Header */}
      <div className="feature-head">
        <div>
          <h1>Budget Planner</h1>
          <p className="feature-sub">Set monthly spending limits by category.</p>
        </div>
      </div>

      {/* Alerts */}
      {error && <div className="feature-banner error">{error}</div>}
      {successMessage && <div className="feature-banner success">{successMessage}</div>}

      {/* Add / Edit form */}
      <form className="feature-form" onSubmit={handleSubmit}>
        <h3>{editingId ? "Edit Budget" : "Add Budget"}</h3>
        <div className="feature-form-grid">
          {/* Category dropdown */}
          <div className="feature-field">
            <label>Category <span className="req">*</span></label>
            <select name="category" value={form.category} onChange={handleChange}>
              <option value="" disabled>Select…</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            {fieldErrors.category && (
              <span className="feature-field-error">{fieldErrors.category}</span>
            )}
          </div>

          {/* Budget amount */}
          <div className="feature-field">
            <label>Budget Amount (₹) <span className="req">*</span></label>
            <input name="limitAmount" type="number" min="0" value={form.limitAmount}
                   onChange={handleChange} placeholder="10000" />
            {fieldErrors.limitAmount && (
              <span className="feature-field-error">{fieldErrors.limitAmount}</span>
            )}
          </div>

          {/* Month — a real month picker producing "YYYY-MM". */}
          <div className="feature-field">
            <label>Month <span className="req">*</span></label>
            <input name="month" type="month" value={form.month}
                   onChange={handleChange} />
            {fieldErrors.month && (
              <span className="feature-field-error">{fieldErrors.month}</span>
            )}
          </div>
        </div>

        <div className="feature-form-actions">
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? "Saving..." : editingId ? "Update Budget" : "Save Budget"}
          </button>
          {editingId && (
            <button type="button" className="btn-ghost" onClick={resetForm}>
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Budget cards */}
      <div className="feature-list">
        <h3>Your Budgets</h3>

        {loading ? (
          <p className="feature-loading">Loading budgets...</p>
        ) : budgets.length === 0 ? (
          <div className="feature-empty">
            <p>No budgets found.</p>
            <p>Create your first monthly budget.</p>
          </div>
        ) : (
          // Responsive card grid.
          <div className="card-grid">
            {budgets.map((item) => {
              // Spend-vs-limit fields now come from the backend.
              const spent = item.spentAmount || 0;
              const percent = Math.round(item.percentageUsed || 0);
              const remaining = item.remainingAmount ?? 0;
              const over = spent > item.limitAmount; // exceeded the limit
              return (
                <div className="record-card" key={item.id}>
                  <span className="record-tag">{item.category}</span>
                  <p className="record-amount amount-pos">
                    Budget ₹{item.limitAmount.toLocaleString("en-IN")}
                  </p>

                  {/* Spend progress */}
                  <div className="budget-progress">
                    <div className="budget-progress-bar">
                      <div
                        className={`budget-progress-fill ${over ? "over" : ""}`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <div className="budget-progress-meta">
                      <span>Spent ₹{spent.toLocaleString("en-IN")}</span>
                      <span className={over ? "over-text" : ""}>
                        {over
                          ? `Over by ₹${(spent - item.limitAmount).toLocaleString("en-IN")}`
                          : `₹${remaining.toLocaleString("en-IN")} left`}
                      </span>
                    </div>
                  </div>

                  <p className="record-date">Month: {formatMonth(item.month)}</p>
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

export default Budget;
