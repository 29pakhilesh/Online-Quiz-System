import { Navigate } from "react-router-dom";

export function ProtectedRoute({ auth, role, children }) {
  if (!auth) return <Navigate to="/login/student" replace />;
  if (auth.user.role !== role) return <Navigate to={`/${auth.user.role}`} replace />;
  return children;
}
