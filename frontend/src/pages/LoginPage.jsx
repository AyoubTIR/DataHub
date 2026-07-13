import { useCallback, useState } from "react";
import { useNavigate, useLocation, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { Logo } from "../components/Logo.jsx";
import { SignalHero } from "../components/SignalHero.jsx";
import { GoogleLoginButton } from "../components/GoogleLoginButton.jsx";

export function LoginPage() {
  const { isAuthenticated, loginWithGoogle, isAuthenticating } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState(null);

  const from = location.state?.from?.pathname || "/home";

  const handleCredential = useCallback(
    async (idToken) => {
      setError(null);
      try {
        await loginWithGoogle(idToken);
        navigate(from, { replace: true });
      } catch {
        setError("La connexion a échoué. Réessayez.");
      }
    },
    [loginWithGoogle, navigate, from]
  );

  if (isAuthenticated) {
    return <Navigate to="/home" replace />;
  }

  return (
    <div className="login-page grid-paper-dark">
      <div className="login-glow" aria-hidden="true" />

      <header className="login-top">
        <Logo tone="light" size={30} />
      </header>

      <main className="login-main">
        <div className="login-visual">
          <SignalHero />
        </div>

        <div className="login-card card">
          <p className="eyebrow">Analyse de datasets</p>
          <h1>DataHub</h1>
          <p className="login-copy">
            Importez un CSV, un Excel ou un JSON. DataHub calcule les valeurs
            manquantes, les doublons, les distributions, les corrélations et
            repère ce qui sort du lot puis vous l'explique en clair.
          </p>

          <GoogleLoginButton onCredential={handleCredential} disabled={isAuthenticating} />

          {isAuthenticating && <p className="login-status">Connexion en cours…</p>}
          {error && <p className="field-error login-status">{error}</p>}

          <p className="login-fineprint">
            En vous connectant, vous acceptez que DataHub associe vos rapports
            à votre compte Google pour la durée de la session.
          </p>
        </div>
      </main>
    </div>
  );
}