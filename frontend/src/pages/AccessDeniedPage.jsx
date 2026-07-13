import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { Logo } from "../components/Logo.jsx";

export function AccessDeniedPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="denied-page grid-paper-dark">
      <div className="denied-glow" aria-hidden="true" />

      <header className="denied-top">
        <Logo tone="light" size={30} />
      </header>

      <main className="denied-main">
        <svg className="denied-visual" viewBox="0 0 200 120" role="img" aria-label="Accès bloqué à ce rapport">
          <g opacity="0.5">
            <circle cx="30" cy="30" r="4" fill="var(--structure)" />
            <circle cx="30" cy="60" r="4" fill="var(--structure)" />
            <circle cx="30" cy="90" r="4" fill="var(--structure)" />
            <circle cx="170" cy="30" r="4" fill="var(--structure)" />
            <circle cx="170" cy="60" r="4" fill="var(--structure)" />
            <circle cx="170" cy="90" r="4" fill="var(--structure)" />
            <line x1="30" y1="30" x2="170" y2="30" stroke="var(--line-dark)" strokeWidth="1" strokeDasharray="2 5" />
            <line x1="30" y1="60" x2="170" y2="60" stroke="var(--line-dark)" strokeWidth="1" strokeDasharray="2 5" />
            <line x1="30" y1="90" x2="170" y2="90" stroke="var(--line-dark)" strokeWidth="1" strokeDasharray="2 5" />
          </g>
          <circle cx="100" cy="60" r="16" fill="var(--deep-3)" stroke="var(--signal)" strokeWidth="2" />
          <path d="M93 60h14M100 53v14" stroke="var(--signal)" strokeWidth="2.5" strokeLinecap="round" transform="rotate(45 100 60)" />
        </svg>

        <p className="eyebrow denied-code">Erreur 403</p>
        <h1>Accès refusé</h1>
        <p className="denied-copy">
          Vous n'êtes ni propriétaire ni destinataire d'un partage pour ce rapport. Demandez au
          propriétaire de le partager avec votre email, ou revenez à vos rapports.
        </p>

        <div className="denied-actions">
          <Link to={isAuthenticated ? "/home" : "/login"} className="btn btn-primary">
            {isAuthenticated ? "Retour à l'accueil" : "Se connecter"}
          </Link>
        </div>
      </main>
    </div>
  );
}