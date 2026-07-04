// Expense page — FinPilot AI (Phase 2)
//
// Full CRUD UI for the authenticated user's expenses. All API communication
// goes through expenseService.js (never Axios directly). Includes an add/edit
// form, a responsive card list, loading indicator, empty state, and green/red
// alert banners. The list refreshes automatically after every operation.

import { useState, useEffect } from "react";
import {
  getExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
} from "../services/expenseService";
import "../styles/feature.css";

// Blank form template (also used to reset after submit).
const EMPTY_FORM = {
  category: "",
  description: "",
  amount: "",
  expenseDate: "",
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

function Expense() {
  // --- State ---
  const [expenseList, setExpenseList] = useState([]);   // records from the backend
  const [form, setForm] = useState(EMPTY_FORM);         // add/edit form values
  const [editingId, setEditingId] = useState(null);     // null = adding, else editing this id
  const [loading, setLoading] = useState(true);         // list/API loading flag
  const [error, setError] = useState("");               // red alert text
  const [successMessage, setSuccessMessage] = useState(""); // green alert text
  const [fieldErrors, setFieldErrors] = useState({});   // per-field validation messages

  // --- Load all expenses from the backend ---
  const loadExpenses = async () => {
    setLoading(true);
    try {
      const data = await getExpenses();
      setExpenseList(data);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load expenses.");
    } finally {
      setLoading(false);
    }
  };

  // Load once when the page mounts.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadExpenses();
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
    if (!form.amount) errors.amount = "Amount is required.";
    if (!form.expenseDate) errors.expenseDate = "Expense date is required.";
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    // Payload with camelCase keys (matches the Expense backend schema).
    const payload = {
      category: form.category,
      description: form.description || null,
      amount: Number(form.amount),
      expenseDate: form.expenseDate,
    };

    setLoading(true);
    try {
      if (editingId) {
        // Update an existing expense.
        await updateExpense(editingId, payload);
        setSuccessMessage("Expense updated successfully.");
      } else {
        // Create a new expense.
        await createExpense(payload);
        setSuccessMessage("Expense added successfully.");
      }
      resetForm();
      await loadExpenses(); // auto-refresh the list
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to save expense.");
      setLoading(false); // loadExpenses() would normally clear this
    }
  };

  // --- Load a record into the form for editing ---
  const handleEdit = (item) => {
    setEditingId(item.id);
    setForm({
      category: item.category,
      description: item.description || "",
      amount: item.amount,
      expenseDate: item.expenseDate,
    });
    setError("");
    setSuccessMessage("");
    setFieldErrors({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // --- Delete a record ---
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this expense record?")) return;
    setError("");
    setSuccessMessage("");
    try {
      await deleteExpense(id);
      setSuccessMessage("Expense deleted.");
      if (editingId === id) resetForm(); // clear form if it held this row
      await loadExpenses(); // auto-refresh
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to delete expense.");
    }
  };

  // Total for the header stat.
  const total = expenseList.reduce((sum, e) => sum + e.amount, 0);

  return (
    <div className="feature">
      {/* Header */}
      <div className="feature-head">
        <div>
          <h1>Expenses</h1>
          <p className="feature-sub">Record and manage where your money goes.</p>
        </div>
        <div className="feature-total">
          <span>Total Expenses</span>
          <strong>₹{total.toLocaleString("en-IN")}</strong>
        </div>
      </div>

      {/* Alerts */}
      {error && <div className="feature-banner error">{error}</div>}
      {successMessage && <div className="feature-banner success">{successMessage}</div>}

      {/* Add / Edit form */}
      <form className="feature-form" onSubmit={handleSubmit}>
        <h3>{editingId ? "Edit Expense" : "Add Expense"}</h3>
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

          {/* Description */}
          <div className="feature-field">
            <label>Description</label>
            <input name="description" value={form.description}
                   onChange={handleChange} placeholder="Lunch, groceries…" />
          </div>

          {/* Amount */}
          <div className="feature-field">
            <label>Amount (₹) <span className="req">*</span></label>
            <input name="amount" type="number" min="0" value={form.amount}
                   onChange={handleChange} placeholder="350" />
            {fieldErrors.amount && (
              <span className="feature-field-error">{fieldErrors.amount}</span>
            )}
          </div>

          {/* Expense date */}
          <div className="feature-field">
            <label>Expense Date <span className="req">*</span></label>
            <input name="expenseDate" type="date" value={form.expenseDate}
                   onChange={handleChange} />
            {fieldErrors.expenseDate && (
              <span className="feature-field-error">{fieldErrors.expenseDate}</span>
            )}
          </div>
        </div>

        <div className="feature-form-actions">
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? "Saving..." : editingId ? "Update Expense" : "Save Expense"}
          </button>
          {editingId && (
            <button type="button" className="btn-ghost" onClick={resetForm}>
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Expense list */}
      <div className="feature-list">
        <h3>Your Expenses</h3>

        {loading ? (
          <p className="feature-loading">Loading...</p>
        ) : expenseList.length === 0 ? (
          <div className="feature-empty">
            <p>No expenses found.</p>
            <p>Start by adding your first expense.</p>
          </div>
        ) : (
          // Responsive card grid.
          <div className="card-grid">
            {expenseList.map((item) => (
              <div className="record-card" key={item.id}>
                <span className="record-tag">{item.category}</span>
                <p className="record-desc">{item.description || "—"}</p>
                <p className="record-amount amount-neg">
                  ₹{item.amount.toLocaleString("en-IN")}
                </p>
                <p className="record-date">{item.expenseDate}</p>
                <div className="record-actions">
                  <button className="btn-edit" onClick={() => handleEdit(item)}>Edit</button>
                  <button className="btn-delete" onClick={() => handleDelete(item.id)}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default Expense;
