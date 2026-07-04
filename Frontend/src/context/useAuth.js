// useAuth — convenience hook to read the auth context.
//
// Kept in its own file (separate from AuthContext.jsx) so that the context
// module only exports the AuthProvider component. This satisfies React Fast
// Refresh, which requires component files to export only components.
//
// Usage: const { user, isAuthenticated, login, logout } = useAuth();

import { useContext } from "react";
import AuthContext from "./AuthContext";

export function useAuth() {
  return useContext(AuthContext);
}
