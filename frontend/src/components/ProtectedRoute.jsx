import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export function ProtectedRoute({ children, requireAdmin = false }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  // Non connecté → page de login (on mémorise la destination pour y revenir après).
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // Connecté mais droits insuffisants → "Accès refusé", et surtout PAS le login :
  // c'est une exigence explicite du brief (403 ≠ 401).
  if (requireAdmin && user?.role !== "ADMIN") {
    return <Navigate to="/access-denied" replace />;
  }

  return children;
}