import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { api, setUnauthorizedHandler } from "../services/api.js";

const AuthContext = createContext(null);

// Le JWT vit uniquement en mémoire (contexte React), comme prévu au brief :
// rien n'est écrit dans le navigateur, donc rien n'est volable par un XSS.
// Contrepartie assumée : un rechargement de page déconnecte l'utilisateur.
export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [authError, setAuthError] = useState(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setAuthError(null);
  }, []);

  // Toute réponse 401 de l'API (token expiré, secret changé, gateway redémarré)
  // déconnecte proprement : le ProtectedRoute renvoie alors vers /login au lieu
  // de laisser l'utilisateur devant un écran vide.
  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const loginWithGoogle = useCallback(async (idToken) => {
    setIsAuthenticating(true);
    setAuthError(null);
    try {
      const result = await api.loginWithGoogle(idToken);
      setToken(result.token);
      setUser(result.user);
      return result.user;
    } catch (err) {
      setAuthError(err.message || "Connexion impossible.");
      throw err;
    } finally {
      setIsAuthenticating(false);
    }
  }, []);

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token && user),
      isAuthenticating,
      authError,
      loginWithGoogle,
      logout,
    }),
    [token, user, isAuthenticating, authError, loginWithGoogle, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé dans un <AuthProvider>.");
  return ctx;
}
