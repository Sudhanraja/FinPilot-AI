// incomeService.js — API service layer for income records.
//
// Wraps the backend's /income endpoints in reusable functions so React
// components don't call Axios directly. Reuses the shared `api` instance
// (base URL, JWT interceptor, 401 handling already configured there).
//
// Every function uses try/catch to log the error and re-throws it, so the
// calling component can catch it and show a user-friendly message.

import api from "./api";

/**
 * getIncome — fetch all income records for the authenticated user.
 * GET /income
 * @returns {Promise<Array>} list of income objects
 */
export async function getIncome() {
  try {
    const response = await api.get("/income");
    return response.data;
  } catch (error) {
    // Re-throw so the page can display the error.
    console.error("getIncome failed:", error);
    throw error;
  }
}

/**
 * createIncome — create a new income record.
 * POST /income
 * @param {Object} data income payload (e.g. { source, amount, receivedDate, description })
 * @returns {Promise<Object>} the created income object
 */
export async function createIncome(data) {
  try {
    const response = await api.post("/income", data);
    return response.data;
  } catch (error) {
    console.error("createIncome failed:", error);
    throw error;
  }
}

/**
 * getIncomeById — fetch a single income record by id.
 * GET /income/{id}
 * @param {number|string} id the income record id
 * @returns {Promise<Object>} the matching income object
 */
export async function getIncomeById(id) {
  try {
    const response = await api.get(`/income/${id}`);
    return response.data;
  } catch (error) {
    console.error(`getIncomeById(${id}) failed:`, error);
    throw error;
  }
}

/**
 * updateIncome — update an existing income record.
 * PUT /income/{id}
 * @param {number|string} id the income record id
 * @param {Object} data fields to update
 * @returns {Promise<Object>} the updated income object
 */
export async function updateIncome(id, data) {
  try {
    const response = await api.put(`/income/${id}`, data);
    return response.data;
  } catch (error) {
    console.error(`updateIncome(${id}) failed:`, error);
    throw error;
  }
}

/**
 * deleteIncome — delete an income record.
 * DELETE /income/{id}
 * @param {number|string} id the income record id
 * @returns {Promise<Object>} the backend's confirmation response
 */
export async function deleteIncome(id) {
  try {
    const response = await api.delete(`/income/${id}`);
    return response.data;
  } catch (error) {
    console.error(`deleteIncome(${id}) failed:`, error);
    throw error;
  }
}
