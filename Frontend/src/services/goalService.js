// goalService.js — API service layer for financial goal records.
//
// Wraps the backend's /goal endpoints in reusable functions so React
// components don't call Axios directly. Reuses the shared `api` instance
// (base URL, JWT interceptor, 401 handling already configured there).
//
// Every function uses try/catch to log the error and re-throws it, so the
// calling component can catch it and show a user-friendly message.

import api from "./api";

/**
 * getGoals — fetch all goal records for the authenticated user.
 * GET /goal
 * @returns {Promise<Array>} list of goal objects
 */
export async function getGoals() {
  try {
    const response = await api.get("/goals");
    return response.data;
  } catch (error) {
    // Re-throw so the page can display the error.
    console.error("getGoals failed:", error);
    throw error;
  }
}

/**
 * getGoalById — fetch a single goal record by id.
 * GET /goal/{id}
 * @param {number|string} id the goal record id
 * @returns {Promise<Object>} the matching goal object
 */
export async function getGoalById(id) {
  try {
    const response = await api.get(`/goals/${id}`);
    return response.data;
  } catch (error) {
    console.error(`getGoalById(${id}) failed:`, error);
    throw error;
  }
}

/**
 * createGoal — create a new financial goal record.
 * POST /goal
 * @param {Object} data goal payload (e.g. { goalName, targetAmount, savedAmount, targetDate })
 * @returns {Promise<Object>} the created goal object
 */
export async function createGoal(data) {
  try {
    const response = await api.post("/goals", data);
    return response.data;
  } catch (error) {
    console.error("createGoal failed:", error);
    throw error;
  }
}

/**
 * updateGoal — update an existing goal record.
 * PUT /goal/{id}
 * @param {number|string} id the goal record id
 * @param {Object} data fields to update
 * @returns {Promise<Object>} the updated goal object
 */
export async function updateGoal(id, data) {
  try {
    const response = await api.put(`/goals/${id}`, data);
    return response.data;
  } catch (error) {
    console.error(`updateGoal(${id}) failed:`, error);
    throw error;
  }
}

/**
 * deleteGoal — delete a goal record.
 * DELETE /goal/{id}
 * @param {number|string} id the goal record id
 * @returns {Promise<Object>} the backend's confirmation response
 */
export async function deleteGoal(id) {
  try {
    const response = await api.delete(`/goals/${id}`);
    return response.data;
  } catch (error) {
    console.error(`deleteGoal(${id}) failed:`, error);
    throw error;
  }
}
