import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { api } from "../services/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [authError, setAuthError] = useState(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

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

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setAuthError(null);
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
