// ============================================================
// À placer dans : src/app/pages/ForgotPassword.tsx
// ============================================================
import { useState } from "react";
import { Link } from "react-router";
import axios from "axios";

export function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await axios.post("http://127.0.0.1:8000/api/auth/password-reset/", { email });
      setSent(true);
    } catch (err) {
      setError("Une erreur est survenue. Réessayez plus tard.");
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b0f1a] px-4">
        <div className="bg-white rounded-xl p-8 max-w-md w-full text-center">
          <h2 className="text-xl font-bold mb-2">Email envoyé</h2>
          <p className="text-gray-600 text-sm mb-4">
            Si un compte existe avec cette adresse, un lien de réinitialisation vient d'être envoyé.
          </p>
          <Link to="/login" className="text-indigo-600 font-medium">Retour à la connexion</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0b0f1a] px-4">
      <form onSubmit={handleSubmit} className="bg-white rounded-xl p-8 max-w-md w-full">
        <h2 className="text-xl font-bold mb-1">Mot de passe oublié</h2>
        <p className="text-gray-600 text-sm mb-6">
          Entrez votre email, nous vous enverrons un lien de réinitialisation.
        </p>

        <label className="text-sm font-medium">Email</label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="recruteur@talentmatcher.com"
          className="w-full border rounded-md px-3 py-2 mt-1 mb-4"
        />

        {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-indigo-600 text-white rounded-md py-2 font-medium disabled:opacity-60"
        >
          {loading ? "Envoi..." : "Envoyer le lien"}
        </button>

        <Link to="/login" className="block text-center text-sm text-indigo-600 mt-4">
          Retour à la connexion
        </Link>
      </form>
    </div>
  );
}