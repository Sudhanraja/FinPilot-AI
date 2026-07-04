// dashboardService.js — API service layer for dashboard analytics.
//
// Wraps the backend's /dashboard endpoints in reusable functions so React
// components don't call Axios directly. Reuses the shared `api` instance
// (base URL, JWT interceptor, 401 handling already configured there).
//
// Every function uses try/catch to log the error and re-throws it, so the
// calling component can catch it and show a user-friendly message.

import api from "./api";

/**
 * getSummary — overall totals for the authenticated user.
 * GET /dashboard/summary
 * @returns {Promise<Object>} { totalIncome, totalExpense, balance }
 */
export async function getSummary() {
  try {
    const response = await api.get("/dashboard/summary");
    return response.data;
  } catch (error) {
    console.error("getSummary failed:", error);
    throw error;
  }
}

/**
 * getMonthlySummary — income/expense totals for the current month.
 * GET /dashboard/monthly-summary
 * @returns {Promise<Object>} { month, totalIncome, totalExpense, balance }
 */
export async function getMonthlySummary() {
  try {
    const response = await api.get("/dashboard/monthly-summary");
    return response.data;
  } catch (error) {
    console.error("getMonthlySummary failed:", error);
    throw error;
  }
}

/**
 * getRecentTransactions — the user's most recent income + expense entries.
 * GET /dashboard/recent-transactions
 * @returns {Promise<Array>} list of { type, title, amount, date }
 */
export async function getRecentTransactions() {
  try {
    const response = await api.get("/dashboard/recent-transactions");
    return response.data;
  } catch (error) {
    console.error("getRecentTransactions failed:", error);
    throw error;
  }
}
