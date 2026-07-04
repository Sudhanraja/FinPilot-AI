// api.js — shared Axios instance for the FinPilot AI frontend.
//
// Centralizes the base URL, default headers, and timeout, and attaches the
// auth token to every request automatically. Import this `api` instance
// wherever you need to call the backend.

import axios from "axios";

// Create a single reusable Axios instance with shared config.
const api = axios.create({
  baseURL: "http://127.0.0.1:8000",
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});

// --- Request interceptor ------------------------------------------------
// Before each request, attach the stored JWT (if any) as a Bearer token.
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  // Forward any request setup error.
  (error) => Promise.reject(error)
);

// --- Response interceptor -----------------------------------------------
// On a 401 (unauthorized/expired token), clear the stored token. We do not
// redirect here yet — just reject so callers can handle it.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem("token");
    }
    return Promise.reject(error);
  }
);

export default api;
