import { Link } from "react-router-dom";
import { Logo } from "../components/Logo.jsx";

export function NotFoundPage() {
  return (
    <div className="denied-page grid-paper-dark">
      <div className="denied-glow" aria-hidden="true" />

      <header className="denied-top">
        <Logo tone="light" size={30} />
      </header>

      <main className="denied-main">
        <p className="eyebrow denied-code">Erreur 404</p>
        <h1>Page introuvable</h1>
        <p className="denied-copy">Cette page n'existe pas ou plus.</p>
        <div className="denied-actions">
          <Link to="/home" className="btn btn-primary">
            Retour à l'accueil
          </Link>
        </div>
      </main>
    </div>
  );
}