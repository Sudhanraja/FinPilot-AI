// budgetService.js — API service layer for budget records.
//
// Wraps the backend's /budget endpoints in reusable functions so React
// components don't call Axios directly. Reuses the shared `api` instance
// (base URL, JWT interceptor, 401 handling already configured there).
//
// Every function uses try/catch to log the error and re-throws it, so the
// calling component can catch it and show a user-friendly message.

import api from "./api";

/**
 * getBudgets — fetch all budget records for the authenticated user.
 * GET /budget
 * @returns {Promise<Array>} list of budget objects
 */
export async function getBudgets() {
  try {
    const response = await api.get("/budget");
    return response.data;
  } catch (error) {
    // Re-throw so the page can display the error.
    console.error("getBudgets failed:", error);
    throw error;
  }
}

/**
 * getBudgetById — fetch a single budget record by id.
 * GET /budget/{id}
 * @param {number|string} id the budget record id
 * @returns {Promise<Object>} the matching budget object
 */
export async function getBudgetById(id) {
  try {
    const response = await api.get(`/budget/${id}`);
    return response.data;
  } catch (error) {
    console.error(`getBudgetById(${id}) failed:`, error);
    throw error;
  }
}

/**
 * createBudget — create a new monthly budget record.
 * POST /budget
 * @param {Object} data budget payload (e.g. { category, limitAmount, month })
 * @returns {Promise<Object>} the created budget object
 */
export async function createBudget(data) {
  try {
    const response = await api.post("/budget", data);
    return response.data;
  } catch (error) {
    console.error("createBudget failed:", error);
    throw error;
  }
}

/**
 * updateBudget — update an existing budget record.
 * PUT /budget/{id}
 * @param {number|string} id the budget record id
 * @param {Object} data fields to update
 * @returns {Promise<Object>} the updated budget object
 */
export async function updateBudget(id, data) {
  try {
    const response = await api.put(`/budget/${id}`, data);
    return response.data;
  } catch (error) {
    console.error(`updateBudget(${id}) failed:`, error);
    throw error;
  }
}

/**
 * deleteBudget — delete a budget record.
 * DELETE /budget/{id}
 * @param {number|string} id the budget record id
 * @returns {Promise<Object>} the backend's confirmation response
 */
export async function deleteBudget(id) {
  try {
    const response = await api.delete(`/budget/${id}`);
    return response.data;
  } catch (error) {
    console.error(`deleteBudget(${id}) failed:`, error);
    throw error;
  }
}
