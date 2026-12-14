import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";

/**
 * ProtectedRoute — renders children only when the logged-in role
 * is included in the `allowedRoles` array. Falls back to `fallback`
 * (defaults to null) when access is denied.
 *
 * Usage:
 *   <ProtectedRoute allowedRoles={["teacher", "principal"]}>
 *     <SomeComponent />
 *   </ProtectedRoute>
 */
const ProtectedRoute = ({ allowedRoles = [], children, fallback = null }) => {
  const { role } = useContext(AuthContext);

  if (!role || !allowedRoles.includes(role)) {
    return fallback;
  }

  return children;
};

export default ProtectedRoute;