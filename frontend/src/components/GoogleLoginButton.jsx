import { useEffect, useRef, useState } from "react";
import { renderGoogleButton } from "../services/google.js";

export function GoogleLoginButton({ onCredential, disabled }) {
  const containerRef = useRef(null);
  const [failedToLoad, setFailedToLoad] = useState(false);

  useEffect(() => {
    let cancelled = false;

    if (containerRef.current) {
      renderGoogleButton(containerRef.current, onCredential).catch(() => {
        if (!cancelled) setFailedToLoad(true);
      });
    }

    return () => {
      cancelled = true;
    };
  }, [onCredential]);

  return (
    <div className="google-btn-wrap">
      <div ref={containerRef} className="google-btn-slot" aria-disabled={disabled} />
      {failedToLoad && (
        <p className="google-btn-fallback">
          Le bouton Google n'a pas pu se charger. Vérifiez votre connexion et rechargez la page.
        </p>
      )}
    </div>
  );
}
