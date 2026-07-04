// Analytics page — FinPilot AI (Phase 7)
//
// A visual analytics dashboard built with Recharts. All data comes from
// analyticsService.js (which reuses the existing /dashboard/* endpoints);
// this page never calls Axios directly. Sections: summary cards, income vs
// expense (bar), expense categories (pie), monthly trend (line), and a goal
// progress placeholder until a backend endpoint exists.

import { useState, useEffect } from "react";
import {
  getDashboardSummary,
  getIncomeExpenseChart,
  getExpenseCategoryChart,
  getMonthlyTrend,
  getGoalProgress,
} from "../services/analyticsService";
import PageHeader from "../components/PageHeader";
import {
  ResponsiveContainer,
  BarChart, Bar,
  PieChart, Pie, Cell,
  LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from "recharts";

// Palette for the pie chart slices.
const PIE_COLORS = ["#10b981", "#1e3a8a", "#f59e0b", "#ef4444", "#6366f1", "#14b8a6", "#ec4899", "#64748b"];

function Analytics() {
  // --- State ---
  const [summary, setSummary] = useState(null);            // { totalIncome, totalExpense, balance }
  const [incomeExpense, setIncomeExpense] = useState([]);  // [{ month, income, expense }]
  const [categories, setCategories] = useState([]);        // [{ category, amount }]
  const [monthly, setMonthly] = useState(null);            // { month, totalIncome, totalExpense }
  const [goals, setGoals] = useState([]);                  // goal progress (empty for now)
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // --- Load everything in parallel ---
  const loadAnalytics = async () => {
    setLoading(true);
    setError("");
    try {
      const [summaryData, ieData, catData, monthlyData, goalData] = await Promise.all([
        getDashboardSummary(),
        getIncomeExpenseChart(),
        getExpenseCategoryChart(),
        getMonthlyTrend(),
        getGoalProgress(),
      ]);
      setSummary(summaryData);
      setIncomeExpense(ieData);
      setCategories(catData);
      setMonthly(monthlyData);
      setGoals(goalData || []);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load analytics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadAnalytics();
  }, []);

  // ₹ formatter.
  const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

  // Build the monthly-trend line data from the current-month object.
  // (The backend returns a single current-month summary, so we render one point.)
  const trendData = monthly
    ? [{ month: monthly.month, income: monthly.totalIncome, expense: monthly.totalExpense }]
    : [];

  // Is there any chart data at all?
  const hasChartData =
    incomeExpense.length > 0 || categories.length > 0 || trendData.length > 0;

  return (
    <div className="page">
      {/* Scoped styles keep other files untouched. */}
      <style>{`
        .an-error { background: rgba(239,68,68,0.1); color: #ef4444;
          border: 1px solid rgba(239,68,68,0.3); border-radius: 12px; padding: 12px 16px; font-size: 0.9rem; }
        .an-loading, .an-empty { color: #6b7280; padding: 24px 0; text-align: center; }

        .an-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
        .an-card { background: #fff; border: 1px solid #e5e7eb; border-radius: 16px; padding: 20px;
          box-shadow: 0 6px 20px rgba(17,24,39,0.04); position: relative; overflow: hidden; }
        .an-card::before { content: ""; position: absolute; top: 0; left: 0; right: 0; height: 4px; }
        .an-card.green::before { background: linear-gradient(90deg,#10b981,#34d399); }
        .an-card.red::before   { background: linear-gradient(90deg,#ef4444,#f87171); }
        .an-card.blue::before  { background: linear-gradient(90deg,#1e3a8a,#3b5bc0); }
        .an-label { color: #6b7280; font-size: 0.85rem; font-weight: 500; }
        .an-value { font-size: 1.55rem; font-weight: 800; margin-top: 8px; }

        .an-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
        .an-panel { background: #fff; border: 1px solid #e5e7eb; border-radius: 16px; padding: 22px;
          box-shadow: 0 6px 20px rgba(17,24,39,0.04); }
        .an-panel h3 { font-size: 1.05rem; margin-bottom: 16px; }
        .an-panel.full { grid-column: 1 / -1; }

        .goal-card { border: 1px solid #e5e7eb; border-radius: 12px; padding: 14px 16px; margin-bottom: 10px; }
        .goal-card:last-child { margin-bottom: 0; }
        .goal-card-top { display: flex; align-items: center; justify-content: space-between;
          margin-bottom: 10px; gap: 12px; }
        .goal-card-name { font-weight: 700; font-size: 0.95rem; color: #111827; }
        .goal-card-pct { font-weight: 700; font-size: 0.9rem; color: #059669; }
        .goal-card.done .goal-card-pct { color: #059669; }
        .goal-bar { height: 8px; border-radius: 999px; background: #f3f4f6; overflow: hidden; }
        .goal-bar-fill { height: 100%; border-radius: 999px;
          background: linear-gradient(90deg, #10b981, #34d399); transition: width 0.4s ease; }
        .goal-card-meta { display: flex; justify-content: space-between; margin-top: 8px;
          font-size: 0.78rem; color: #6b7280; }
        .goal-badge { font-size: 0.68rem; font-weight: 700; text-transform: uppercase;
          letter-spacing: 0.03em; color: #059669; background: #ecfdf5; border-radius: 999px;
          padding: 3px 8px; }

        @media (max-width: 860px) {
          .an-stats { grid-template-columns: 1fr; }
          .an-grid { grid-template-columns: 1fr; }
        }
      `}</style>

      {/* Header */}
      <PageHeader
        title="Analytics"
        subtitle="Visual insights into your income, expenses, and trends."
      />

      {/* Error */}
      {error && <div className="an-error">{error}</div>}

      {loading ? (
        <p className="an-loading">Loading analytics...</p>
      ) : (
        <>
          {/* Section 1 — Summary cards */}
          <div className="an-stats">
            <div className="an-card green">
              <div className="an-label">Total Income</div>
              <div className="an-value">{money(summary?.totalIncome)}</div>
            </div>
            <div className="an-card red">
              <div className="an-label">Total Expense</div>
              <div className="an-value">{money(summary?.totalExpense)}</div>
            </div>
            <div className="an-card blue">
              <div className="an-label">Balance (Savings)</div>
              <div className="an-value">{money(summary?.balance)}</div>
            </div>
          </div>

          {/* Empty state when there's no chart data at all */}
          {!hasChartData ? (
            <div className="an-panel">
              <div className="an-empty">
                <p>No analytics available yet.</p>
                <p>Start adding income and expenses to see charts.</p>
              </div>
            </div>
          ) : (
            <div className="an-grid">
              {/* Section 2 — Income vs Expense (Bar) */}
              <div className="an-panel">
                <h3>Income vs Expense</h3>
                {incomeExpense.length === 0 ? (
                  <p className="an-empty">No data yet.</p>
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={incomeExpense}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                      <XAxis dataKey="month" fontSize={12} />
                      <YAxis fontSize={12} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="income" fill="#10b981" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="expense" fill="#ef4444" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>

              {/* Section 3 — Expense Categories (Pie) */}
              <div className="an-panel">
                <h3>Expense Categories</h3>
                {categories.length === 0 ? (
                  <p className="an-empty">No expenses yet.</p>
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                      <Pie
                        data={categories}
                        dataKey="amount"
                        nameKey="category"
                        cx="50%"
                        cy="50%"
                        outerRadius={95}
                        label={(entry) => entry.category}
                      >
                        {categories.map((_, i) => (
                          <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v) => money(v)} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>

              {/* Section 4 — Monthly Trend (Line) */}
              <div className="an-panel full">
                <h3>Monthly Trend</h3>
                {trendData.length === 0 ? (
                  <p className="an-empty">No data yet.</p>
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <LineChart data={trendData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                      <XAxis dataKey="month" fontSize={12} />
                      <YAxis fontSize={12} />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="income" stroke="#10b981" strokeWidth={3} />
                      <Line type="monotone" dataKey="expense" stroke="#ef4444" strokeWidth={3} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          )}

          {/* Section 5 — Goal Progress */}
          <div className="an-panel">
            <h3>Goal Progress</h3>
            {!goals || goals.length === 0 ? (
              <p className="an-empty">
                No goals yet. Create a goal to track your progress here.
              </p>
            ) : (
              goals.map((g, i) => {
                const pct = Math.round(g.progress ?? g.progressPercentage ?? 0);
                return (
                  <div className={`goal-card ${g.completed ? "done" : ""}`} key={i}>
                    <div className="goal-card-top">
                      <span className="goal-card-name">{g.goalName || g.name}</span>
                      {g.completed ? (
                        <span className="goal-badge">Achieved</span>
                      ) : (
                        <span className="goal-card-pct">{pct}%</span>
                      )}
                    </div>
                    <div className="goal-bar">
                      <div className="goal-bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="goal-card-meta">
                      <span>Saved: {money(g.savedAmount)}</span>
                      <span>Target: {money(g.targetAmount)}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default Analytics;
