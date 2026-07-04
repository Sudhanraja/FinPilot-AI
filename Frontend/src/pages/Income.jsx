// Income page — FinPilot AI (Phase 1)
//
// Full CRUD UI for the authenticated user's income records:
//   - Add form (POST /income)
//   - List of incomes (GET /income)
//   - Edit an existing income (PUT /income/{id})
//   - Delete an income (DELETE /income/{id})
// Loading indicators + success/error banners, and the list refreshes
// automatically after every create/update/delete. The Axios instance
// attaches the JWT, so all requests are user-scoped.

import { useEffect, useState } from "react";
import api from "../services/api";
import "../styles/feature.css";

// Blank form template (also used to reset after submit).
const EMPTY_FORM = { source: "", amount: "", receivedDate: "", description: "" };

function Income() {
  // --- Data + UI state ---
  const [incomes, setIncomes] = useState([]);        // list from the backend
  const [form, setForm] = useState(EMPTY_FORM);      // add/edit form values
  const [editingId, setEditingId] = useState(null);  // null = adding, else editing this id

  const [listLoading, setListLoading] = useState(true);  // loading the list
  const [saving, setSaving] = useState(false);           // create/update in flight
  const [message, setMessage] = useState(null);          // { type: "success"|"error", text }
  const [fieldErrors, setFieldErrors] = useState({});    // per-field validation messages

  // --- Fetch the user's incomes ---
  const loadIncomes = async () => {
    setListLoading(true);
    try {
      const res = await api.get("/income");
      setIncomes(res.data);
    } catch (error) {
      setMessage({
        type: "error",
        text: error.response?.data?.detail || "Failed to load income.",
      });
    } finally {
      setListLoading(false);
    }
  };

  // Load once on mount.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadIncomes();
  }, []);

  // Auto-dismiss success messages after 1.5s (errors stay until resolved).
  useEffect(() => {
    if (message?.type !== "success") return;
    const timer = setTimeout(() => setMessage(null), 1500);
    return () => clearTimeout(timer);
  }, [message]);

  // --- Form field change ---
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

  // --- Create or update ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage(null);

    // Per-field required checks — shown inline under each field.
    const errors = {};
    if (!form.source.trim()) errors.source = "Source is required.";
    if (!form.amount) errors.amount = "Amount is required.";
    if (!form.receivedDate) errors.receivedDate = "Received date is required.";
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    // Build the payload (camelCase matches the backend schema aliases).
    const payload = {
      source: form.source,
      amount: Number(form.amount),
      receivedDate: form.receivedDate,
      description: form.description || null,
    };

    setSaving(true);
    try {
      if (editingId) {
        // Update existing record.
        await api.put(`/income/${editingId}`, payload);
        setMessage({ type: "success", text: "Income updated successfully." });
      } else {
        // Create new record.
        await api.post("/income", payload);
        setMessage({ type: "success", text: "Income added successfully." });
      }
      resetForm();
      await loadIncomes(); // auto-refresh the list
    } catch (error) {
      setMessage({
        type: "error",
        text: error.response?.data?.detail || "Failed to save income.",
      });
    } finally {
      setSaving(false);
    }
  };

  // --- Load a record into the form for editing ---
  const handleEdit = (item) => {
    setEditingId(item.id);
    setForm({
      source: item.source,
      amount: item.amount,
      receivedDate: item.receivedDate,
      description: item.description || "",
    });
    setMessage(null);
    setFieldErrors({});
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // --- Delete a record ---
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this income record?")) return;
    setMessage(null);
    try {
      await api.delete(`/income/${id}`);
      setMessage({ type: "success", text: "Income deleted." });
      // If we were editing the deleted row, reset the form.
      if (editingId === id) resetForm();
      await loadIncomes(); // auto-refresh
    } catch (error) {
      setMessage({
        type: "error",
        text: error.response?.data?.detail || "Failed to delete income.",
      });
    }
  };

  // Sum for a quick header stat.
  const total = incomes.reduce((sum, i) => sum + i.amount, 0);

  return (
    <div className="feature">
      {/* Header */}
      <div className="feature-head">
        <div>
          <h1>Income</h1>
          <p className="feature-sub">Track every source of money coming in.</p>
        </div>
        <div className="feature-total">
          <span>Total Income</span>
          <strong>₹{total.toLocaleString("en-IN")}</strong>
        </div>
      </div>

      {/* Success / error banner */}
      {message && (
        <div className={`feature-banner ${message.type}`}>{message.text}</div>
      )}

      {/* Add / Edit form */}
      <form className="feature-form" onSubmit={handleSubmit}>
        <h3>{editingId ? "Edit Income" : "Add Income"}</h3>
        <div className="feature-form-grid">
          <div className="feature-field">
            <label>Source <span className="req">*</span></label>
            <input name="source" value={form.source} onChange={handleChange}
                   placeholder="Salary, Freelance…" />
            {fieldErrors.source && (
              <span className="feature-field-error">{fieldErrors.source}</span>
            )}
          </div>
          <div className="feature-field">
            <label>Amount (₹) <span className="req">*</span></label>
            <input name="amount" type="number" min="0" value={form.amount}
                   onChange={handleChange} placeholder="50000" />
            {fieldErrors.amount && (
              <span className="feature-field-error">{fieldErrors.amount}</span>
            )}
          </div>
          <div className="feature-field">
            <label>Received Date <span className="req">*</span></label>
            <input name="receivedDate" type="date" value={form.receivedDate}
                   onChange={handleChange} />
            {fieldErrors.receivedDate && (
              <span className="feature-field-error">{fieldErrors.receivedDate}</span>
            )}
          </div>
          <div className="feature-field">
            <label>Description (optional)</label>
            <input name="description" value={form.description}
                   onChange={handleChange} placeholder="Note…" />
          </div>
        </div>

        <div className="feature-form-actions">
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? "Saving..." : editingId ? "Update Income" : "Add Income"}
          </button>
          {editingId && (
            <button type="button" className="btn-ghost" onClick={resetForm}>
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Income list */}
      <div className="feature-list">
        <h3>Your Income Records</h3>

        {listLoading ? (
          <p className="feature-loading">Loading income…</p>
        ) : incomes.length === 0 ? (
          <p className="feature-empty">No income records yet. Add your first above.</p>
        ) : (
          <div className="feature-table-wrap">
            <table className="feature-table">
              <thead>
                <tr>
                  <th>Source</th>
                  <th>Amount</th>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {incomes.map((item) => (
                  <tr key={item.id}>
                    <td>{item.source}</td>
                    <td className="amount-pos">₹{item.amount.toLocaleString("en-IN")}</td>
                    <td>{item.receivedDate}</td>
                    <td>{item.description || "—"}</td>
                    <td className="row-actions">
                      <button className="btn-edit" onClick={() => handleEdit(item)}>Edit</button>
                      <button className="btn-delete" onClick={() => handleDelete(item.id)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default Income;
