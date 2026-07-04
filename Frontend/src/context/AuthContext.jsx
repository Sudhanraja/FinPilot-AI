// AuthContext — global authentication state for FinPilot AI.
//
// Provides the current user, JWT token, auth status, and login/logout
// actions to the whole app via React Context. The token is persisted in
// localStorage so the session survives page reloads.
//
// On startup (and right after login) the saved token is verified by
// fetching the user profile from GET /auth/me. The Axios instance attaches
// the Bearer token automatically.

import {
  createContext,
  useEffect,
  useState,
} from "react";
import api from "../services/api";

// The context object. Components consume it via the useAuth() hook below.
const AuthContext = createContext();

// Single source of truth for the localStorage key, to avoid typos.
const TOKEN_KEY = "token";

/**
 * AuthProvider — wrap the app with this so any component can access auth.
 */
export function AuthProvider({ children }) {
  // --- State ---
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  /**
   * logout — clear the session everywhere.
   */
  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    setToken(null);
    setIsAuthenticated(false);
  };

  /**
   * fetchCurrentUser — verify the saved token by loading the profile from
   * GET /auth/me. On success, populate user/token/isAuthenticated; on any
   * failure (401 or otherwise), clear the session via logout().
   */
  const fetchCurrentUser = async (activeToken) => {
    try {
      const response = await api.get("/auth/me");
      // Token is valid → store the user and mark authenticated.
      setUser(response.data);
      setToken(activeToken);
      setIsAuthenticated(true);
    } catch {
      // Token missing/expired/invalid → clear everything.
      logout();
    }
  };

  // --- Startup: restore any saved session from localStorage ---
  useEffect(() => {
    const initAuth = async () => {
      const savedToken = localStorage.getItem(TOKEN_KEY);

      if (savedToken) {
        // Verify the token by fetching the current user.
        await fetchCurrentUser(savedToken);
      } else {
        // No token → unauthenticated.
        setIsAuthenticated(false);
      }

      // Startup check complete.
      setLoading(false);
    };

    initAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- Actions ---

  /**
   * login — persist the token, then load the user profile.
   * @param {string} newToken JWT returned by the backend on sign-in.
   */
  const login = async (newToken) => {
    localStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    setIsAuthenticated(true);

    // Immediately fetch the user profile via GET /auth/me.
    await fetchCurrentUser(newToken);
  };

  /**
   * updateUser — merge partial fields into the current user in memory.
   * Used after profile edits (e.g. avatar upload) so the whole app reflects
   * the change immediately, without re-fetching /auth/me.
   * @param {object} patch Partial user fields to merge (e.g. { avatarUrl }).
   */
  const updateUser = (patch) => {
    setUser((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  // Value exposed to all consumers of the context.
  const value = {
    user,
    token,
    loading,
    isAuthenticated,
    login,
    logout,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// The useAuth() hook lives in ./useAuth.js so this file only exports the
// AuthProvider component (required by React Fast Refresh).

export default AuthContext;
