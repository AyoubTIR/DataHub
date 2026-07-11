import { useState } from "react";
import { Modal } from "./Modal.jsx";
import { api, ApiError } from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";

export function ShareModal({ reportId, onClose }) {
  const { token } = useAuth();
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;

    setIsSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      await api.shareReport(reportId, email.trim(), token);
      setSuccess(
        `Partage enregistré pour ${email.trim()}. Il sera actif dès sa prochaine connexion Google.`
      );
      setEmail("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Le partage a échoué.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal title="Partager ce rapport" onClose={onClose}>
      <form className="field" onSubmit={handleSubmit}>
        <label className="field-label" htmlFor="share-email">
          Email de la personne
        </label>
        <input
          id="share-email"
          type="email"
          required
          className="input"
          placeholder="prenom.nom@exemple.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={isSubmitting}
        />
        {error && <p className="field-error">{error}</p>}
        {success && <p style={{ fontSize: 13, color: "#0f8f81" }}>{success}</p>}
        <button type="submit" className="btn btn-primary btn-block" disabled={isSubmitting}>
          {isSubmitting ? "Partage…" : "Partager"}
        </button>
      </form>
    </Modal>
  );
}
