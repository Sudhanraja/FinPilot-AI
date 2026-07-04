// analyticsService.js — API service layer for the analytics dashboard.
//
// Reuses the existing backend /dashboard endpoints (no dedicated /analytics
// router exists). Wraps them in reusable functions so React components don't
// call Axios directly, using the shared `api` instance (base URL, JWT
// interceptor, 401 handling already configured there).
//
// Every function uses try/catch to log the error and re-throws it, so the
// calling component can catch it and show a user-friendly message.

import api from "./api";

/**
 * getDashboardSummary — fetch headline totals for the analytics dashboard.
 * GET /dashboard/summary
 * @returns {Promise<Object>} { totalIncome, totalExpense, balance }
 */
export async function getDashboardSummary() {
  try {
    const response = await api.get("/dashboard/summary");
    return response.data;
  } catch (error) {
    // Re-throw so the page can display the error.
    console.error("getDashboardSummary failed:", error);
    throw error;
  }
}

/**
 * getIncomeExpenseChart — fetch income vs expense data for a Recharts chart.
 * GET /dashboard/income-vs-expense
 * @returns {Promise<Array>} chart-ready income/expense data points
 */
export async function getIncomeExpenseChart() {
  try {
    const response = await api.get("/dashboard/income-vs-expense");
    return response.data;
  } catch (error) {
    console.error("getIncomeExpenseChart failed:", error);
    throw error;
  }
}

/**
 * getExpenseCategoryChart — fetch category-wise expense totals.
 * GET /dashboard/category-breakdown
 * @returns {Promise<Array>} list of { category, amount }
 */
export async function getExpenseCategoryChart() {
  try {
    const response = await api.get("/dashboard/category-breakdown");
    return response.data;
  } catch (error) {
    console.error("getExpenseCategoryChart failed:", error);
    throw error;
  }
}

/**
 * getMonthlyTrend — fetch the current month's income and expense values.
 * GET /dashboard/monthly-summary
 * @returns {Promise<Object>} { month, totalIncome, totalExpense, balance }
 */
export async function getMonthlyTrend() {
  try {
    const response = await api.get("/dashboard/monthly-summary");
    return response.data;
  } catch (error) {
    console.error("getMonthlyTrend failed:", error);
    throw error;
  }
}

/**
 * getGoalProgress — goal completion percentages.
 *
 * Reuses the existing GET /goals endpoint (which returns each goal's
 * targetAmount and savedAmount) and computes a progress percentage per goal
 * on the client. Percentage is capped at 100.
 *
 * @returns {Promise<Array>} list of
 *   { goalName, targetAmount, savedAmount, remaining, progress, completed }
 */
export async function getGoalProgress() {
  try {
    const response = await api.get("/goals");
    const goals = Array.isArray(response.data) ? response.data : [];

    return goals.map((g) => {
      const target = Number(g.targetAmount) || 0;
      const saved = Number(g.savedAmount) || 0;
      const progress = target > 0 ? Math.min((saved / target) * 100, 100) : 0;
      return {
        goalName: g.goalName,
        targetAmount: target,
        savedAmount: saved,
        remaining: Math.max(target - saved, 0),
        progress: Math.round(progress),
        completed: saved >= target && target > 0,
      };
    });
  } catch (error) {
    console.error("getGoalProgress failed:", error);
    throw error;
  }
}
