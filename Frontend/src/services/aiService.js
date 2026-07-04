// aiService.js — API service layer for the AI Financial Advisor.
//
// Wraps the backend's /ai endpoints in reusable functions so React
// components don't call Axios directly. Reuses the shared `api` instance
// (base URL, JWT interceptor, 401 handling already configured there).
//
// Every function uses try/catch to log the error and re-throws it, so the
// calling component can catch it and show a user-friendly message.

import api from "./api";

/**
 * askAI — send a finance question to the AI advisor and get a reply.
 * POST /ai/chat
 * @param {string} question the user's question
 * @returns {Promise<Object>} { question, answer, user, model }
 */
export async function askAI(question) {
  try {
    // The backend expects { message: "..." } and returns the answer.
    const response = await api.post("/ai/chat", { message: question });
    return response.data;
  } catch (error) {
    // Re-throw so the page can display the error.
    console.error("askAI failed:", error);
    throw error;
  }
}

/**
 * getSuggestions — fetch AI-generated financial tips for the user.
 * GET /ai/tips
 * @returns {Promise<Object>} { financialHealth, monthlyIncome, financialTips, ... }
 */
export async function getSuggestions() {
  try {
    const response = await api.get("/ai/tips");
    return response.data;
  } catch (error) {
    console.error("getSuggestions failed:", error);
    throw error;
  }
}
