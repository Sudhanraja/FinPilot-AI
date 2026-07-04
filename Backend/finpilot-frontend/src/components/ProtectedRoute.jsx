/**
 * ProtectedRoute component.
 *
 * Will later guard routes that require authentication. For now it simply
 * renders its children unchanged (no auth logic yet).
 */

// Renders child routes/elements as-is (placeholder, no auth check).
function ProtectedRoute({ children }) {
  return children;
}

export default ProtectedRoute;
