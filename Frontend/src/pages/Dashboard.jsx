// Dashboard page — FinPilot AI (Phase 3)
//
// The user's financial overview: a welcome message, quick-statistic cards
// (Total Income, Total Expenses, Savings/Balance, This Month), and a list of
// recent transactions. All data comes from dashboardService.js (never Axios
// directly). The AuthContext supplies the logged-in user's name.

import { useState, useEffect } from "react";
import { useAuth } from "../context/useAuth";
import PageHeader from "../components/PageHeader";
import {
  getSummary,
  getMonthlySummary,
  getRecentTransactions,
} from "../services/dashboardService";

function Dashboard() {
  const { user } = useAuth();

  // --- State ---
  const [summary, setSummary] = useState(null);       // { totalIncome, totalExpense, balance }
  const [monthly, setMonthly] = useState(null);       // { month, totalIncome, ... }
  const [transactions, setTransactions] = useState([]); // recent income/expense
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // --- Load all dashboard data in parallel ---
  const loadDashboard = async () => {
    setLoading(true);
    setError("");
    try {
      // Fetch summary, monthly summary, and recent transactions together.
      const [summaryData, monthlyData, txnData] = await Promise.all([
        getSummary(),
        getMonthlySummary(),
        getRecentTransactions(),
      ]);
      setSummary(summaryData);
      setMonthly(monthlyData);
      setTransactions(txnData);
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to load dashboard data.");
    } finally {
      setLoading(false);
    }
  };

  // Load once on mount.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadDashboard();
  }, []);

  // Helper: format a number as ₹ with Indian grouping.
  const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

  return (
    <div className="page">
      {/* Scoped styles keep other files untouched. */}
      <style>{`
        .dash-banner { background: rgba(239,68,68,0.1); color: #ef4444;
          border: 1px solid rgba(239,68,68,0.3); border-radius: 12px; padding: 12px 16px; font-size: 0.9rem; }
        .dash-loading { color: #6b7280; padding: 20px 0; }

        .stat-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
        .stat-card { background: #fff; border: 1px solid #e5e7eb; border-radius: 16px;
          padding: 20px; box-shadow: 0 6px 20px rgba(17,24,39,0.04);
          transition: transform 0.2s ease, box-shadow 0.2s ease; position: relative; overflow: hidden; }
        .stat-card:hover { transform: translateY(-4px); box-shadow: 0 14px 30px rgba(16,185,129,0.12); }
        .stat-card::before { content: ""; position: absolute; top: 0; left: 0; right: 0; height: 4px; }
        .stat-card.green::before  { background: linear-gradient(90deg,#10b981,#34d399); }
        .stat-card.red::before    { background: linear-gradient(90deg,#ef4444,#f87171); }
        .stat-card.blue::before   { background: linear-gradient(90deg,#1e3a8a,#3b5bc0); }
        .stat-card.amber::before  { background: linear-gradient(90deg,#f59e0b,#fbbf24); }
        .stat-top { display: flex; align-items: center; justify-content: space-between; }
        .stat-label { color: #6b7280; font-size: 0.85rem; font-weight: 500; }
        /* Themed icon badge — tinted tile + colored SVG matching the card accent. */
        .stat-ico { width: 36px; height: 36px; border-radius: 10px; display: flex;
          align-items: center; justify-content: center; flex-shrink: 0; }
        .stat-ico svg { width: 19px; height: 19px; }
        .stat-card.green .stat-ico { background: rgba(16,185,129,0.12); color: #059669; }
        .stat-card.red   .stat-ico { background: rgba(239,68,68,0.12);  color: #ef4444; }
        .stat-card.blue  .stat-ico { background: rgba(30,58,138,0.12);  color: #1e3a8a; }
        .stat-card.amber .stat-ico { background: rgba(245,158,11,0.14); color: #d97706; }
        .stat-value { font-size: 1.55rem; font-weight: 800; margin-top: 10px; }

        .panel { background: #fff; border: 1px solid #e5e7eb; border-radius: 16px;
          padding: 22px; box-shadow: 0 6px 20px rgba(17,24,39,0.04); }
        .panel h3 { font-size: 1.05rem; margin-bottom: 16px; }
        .txn-row { display: flex; align-items: center; justify-content: space-between;
          padding: 12px 0; border-bottom: 1px solid #f3f4f6; }
        .txn-row:last-child { border-bottom: none; }
        .txn-left { display: flex; align-items: center; gap: 12px; }
        .txn-dot { width: 38px; height: 38px; border-radius: 10px; display: flex;
          align-items: center; justify-content: center; }
        .txn-dot svg { width: 18px; height: 18px; }
        .txn-dot.income { background: rgba(16,185,129,0.12); color: #059669; }
        .txn-dot.expense { background: rgba(239,68,68,0.12); color: #ef4444; }
        .txn-title { font-weight: 600; font-size: 0.92rem; }
        .txn-date { color: #6b7280; font-size: 0.8rem; }
        .txn-amt.income { color: #059669; font-weight: 700; }
        .txn-amt.expense { color: #ef4444; font-weight: 700; }
        .dash-empty { color: #6b7280; padding: 16px 0; }

        @media (max-width: 860px) { .stat-grid { grid-template-columns: repeat(2, 1fr); } }
        @media (max-width: 480px) { .stat-grid { grid-template-columns: 1fr; } }
      `}</style>

      {/* Welcome */}
      <PageHeader
        title={`Welcome, ${user?.fullName || "there"}`}
        subtitle="Here's your financial overview."
      />

      {/* Error banner */}
      {error && <div className="dash-banner">{error}</div>}

      {loading ? (
        <p className="dash-loading">Loading dashboard...</p>
      ) : (
        <>
          {/* Quick statistics cards */}
          <div className="stat-grid">
            <div className="stat-card green">
              <div className="stat-top">
                <span className="stat-label">Total Income</span>
                <span className="stat-ico">
                  {/* Wallet */}
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
                       strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 7a2 2 0 0 1 2-2h13a1 1 0 0 1 1 1v2" />
                    <path d="M3 7v10a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-3" />
                    <path d="M21 12h-4a2 2 0 0 0 0 4h4a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1z" />
                  </svg>
                </span>
              </div>
              <div className="stat-value">{money(summary?.totalIncome)}</div>
            </div>

            <div className="stat-card red">
              <div className="stat-top">
                <span className="stat-label">Total Expenses</span>
                <span className="stat-ico">
                  {/* Receipt */}
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
                       strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 2h9l3 3v17l-3-2-3 2-3-2-3 2V2z" />
                    <path d="M9 7h6M9 11h6M9 15h4" />
                  </svg>
                </span>
              </div>
              <div className="stat-value">{money(summary?.totalExpense)}</div>
            </div>

            <div className="stat-card blue">
              <div className="stat-top">
                <span className="stat-label">Savings (Balance)</span>
                <span className="stat-ico">
                  {/* Bank */}
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
                       strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 10l9-6 9 6" />
                    <path d="M5 10v8M10 10v8M14 10v8M19 10v8" />
                    <path d="M3 21h18" />
                  </svg>
                </span>
              </div>
              <div className="stat-value">{money(summary?.balance)}</div>
            </div>

            <div className="stat-card amber">
              <div className="stat-top">
                <span className="stat-label">This Month{monthly?.month ? ` (${monthly.month})` : ""}</span>
                <span className="stat-ico">
                  {/* Calendar */}
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
                       strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" />
                    <path d="M3 10h18M8 2v4M16 2v4" />
                  </svg>
                </span>
              </div>
              <div className="stat-value">{money(monthly?.balance)}</div>
            </div>
          </div>

          {/* Recent transactions */}
          <div className="panel">
            <h3>Recent Transactions</h3>
            {transactions.length === 0 ? (
              <p className="dash-empty">No transactions yet. Add income or expenses to see them here.</p>
            ) : (
              transactions.map((t, i) => (
                <div className="txn-row" key={i}>
                  <div className="txn-left">
                    <span className={`txn-dot ${t.type}`}>
                      {/* Themed arrow — inherits the dot's income/expense color. */}
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
                           strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                        {t.type === "income" ? (
                          <>
                            <path d="M12 19V5" />
                            <path d="M6 11l6-6 6 6" />
                          </>
                        ) : (
                          <>
                            <path d="M12 5v14" />
                            <path d="M6 13l6 6 6-6" />
                          </>
                        )}
                      </svg>
                    </span>
                    <div>
                      <div className="txn-title">{t.title}</div>
                      <div className="txn-date">{t.date}</div>
                    </div>
                  </div>
                  <div className={`txn-amt ${t.type}`}>
                    {t.type === "income" ? "+" : "-"}{money(t.amount)}
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default Dashboard;
