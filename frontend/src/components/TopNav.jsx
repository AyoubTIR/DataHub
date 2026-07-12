import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { Logo } from "./Logo.jsx";

export function TopNav() {
  const { user, token, logout } = useAuth();
  const { pathname } = useLocation();
  const isDarkShell = pathname.startsWith("/home") || pathname.startsWith("/reports");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isTokenCopied, setIsTokenCopied] = useState(false);
  const menuRef = useRef(null);

  const initials = (user?.name || user?.email || "?")
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setIsMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

 
  const handleCopyToken = async () => {
    if (!token) return;

    try {
      await navigator.clipboard.writeText(token);
      setIsTokenCopied(true);
      setTimeout(() => setIsTokenCopied(false), 2000);
    } catch {
      window.prompt("Copiez votre token JWT :", token);
    }
  };

  return (
    <header className="topnav">
      <div className="container topnav-inner">
        <Link to="/home" className="topnav-logo">
          <Logo size={26} tone={isDarkShell ? "light" : "dark"} />
        </Link>

        <div className="topnav-user" ref={menuRef}>
          <button
            type="button"
            className={`topnav-avatar-button ${isMenuOpen ? "is-open" : ""}`}
            onClick={() => setIsMenuOpen((current) => !current)}
            aria-haspopup="menu"
            aria-expanded={isMenuOpen}
          >
            {user?.role === "ADMIN" && <span className="topnav-role-dot" aria-hidden="true" />}
            <div className="topnav-avatar" aria-hidden="true">
              {initials}
            </div>
          </button>

          {isMenuOpen && (
            <div className="topnav-menu" role="menu">
              <div className="topnav-menu-profile">
                <div className="topnav-menu-name">{user?.name || user?.email || "Utilisateur"}</div>
                <div className="topnav-menu-email">{user?.email}</div>
              </div>
              {user?.role === "ADMIN" && <span className="badge badge-role">Admin</span>}

              <button
                type="button"
                className="btn btn-ghost btn-sm btn-block"
                onClick={handleCopyToken}
                title="Pour interroger l'API publique depuis Postman"
              >
                {isTokenCopied ? "Token copié ✓" : "Copier mon token API"}
              </button>

              <button
                type="button"
                className="btn btn-ghost btn-sm btn-block topnav-logout"
                onClick={logout}
              >
                Se déconnecter
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
