// expenseService.js — API service layer for expense records.
//
// Wraps the backend's /expense endpoints in reusable functions so React
// components don't call Axios directly. Reuses the shared `api` instance
// (base URL, JWT interceptor, 401 handling already configured there).
//
// Every function uses try/catch to log the error and re-throws it, so the
// calling component can catch it and show a user-friendly message.

import api from "./api";

/**
 * getExpenses — fetch all expense records for the authenticated user.
 * GET /expense
 * @returns {Promise<Array>} list of expense objects
 */
export async function getExpenses() {
  try {
    const response = await api.get("/expense");
    return response.data;
  } catch (error) {
    // Re-throw so the page can display the error.
    console.error("getExpenses failed:", error);
    throw error;
  }
}

/**
 * getExpenseById — fetch a single expense record by id.
 * GET /expense/{id}
 * @param {number|string} id the expense record id
 * @returns {Promise<Object>} the matching expense object
 */
export async function getExpenseById(id) {
  try {
    const response = await api.get(`/expense/${id}`);
    return response.data;
  } catch (error) {
    console.error(`getExpenseById(${id}) failed:`, error);
    throw error;
  }
}

/**
 * createExpense — create a new expense record.
 * POST /expense
 * @param {Object} data expense payload (e.g. { category, amount, expenseDate, description })
 * @returns {Promise<Object>} the created expense object
 */
export async function createExpense(data) {
  try {
    const response = await api.post("/expense", data);
    return response.data;
  } catch (error) {
    console.error("createExpense failed:", error);
    throw error;
  }
}

/**
 * updateExpense — update an existing expense record.
 * PUT /expense/{id}
 * @param {number|string} id the expense record id
 * @param {Object} data fields to update
 * @returns {Promise<Object>} the updated expense object
 */
export async function updateExpense(id, data) {
  try {
    const response = await api.put(`/expense/${id}`, data);
    return response.data;
  } catch (error) {
    console.error(`updateExpense(${id}) failed:`, error);
    throw error;
  }
}

/**
 * deleteExpense — delete an expense record.
 * DELETE /expense/{id}
 * @param {number|string} id the expense record id
 * @returns {Promise<Object>} the backend's confirmation response
 */
export async function deleteExpense(id) {
  try {
    const response = await api.delete(`/expense/${id}`);
    return response.data;
  } catch (error) {
    console.error(`deleteExpense(${id}) failed:`, error);
    throw error;
  }
}
