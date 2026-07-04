// ProtectedRoute — guards routes that require authentication.
//
// Reads auth state from AuthContext: while the startup check runs it shows a
// loading message; once resolved, unauthenticated users are redirected to
// /login, and authenticated users see the protected page.

import { Navigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  // Still determining auth status — avoid flashing a redirect.
  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        Loading...
      </div>
    );
  }

  // Resolved and not signed in — send to the login page.
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Authenticated — render the protected content.
  return children;
}

export default ProtectedRoute;
