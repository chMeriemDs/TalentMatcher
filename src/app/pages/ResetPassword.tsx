// ============================================================
// À placer dans : src/app/pages/ResetPassword.tsx
// ============================================================
import { useState } from "react";
import { useNavigate, useSearchParams,Link } from "react-router";
import axios from "axios";

export  function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const uid = searchParams.get("uid") || "";
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password !== confirm) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }
    if (password.length < 8) {
      setError("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }

    setLoading(true);
    try {
      await axios.post("http://127.0.0.1:8000/api/auth/password-reset/confirm/", {
        uid,
        token,
        new_password: password,
      });
      setSuccess(true);
      setTimeout(() => navigate("/login"), 2500);
    } catch (err: any) {
      setError(
        err.response?.data?.token?.[0] ||
        err.response?.data?.uid?.[0] ||
        "Ce lien est invalide ou a expiré."
      );
    } finally {
      setLoading(false);
    }
  };

  if (!uid || !token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b0f1a] px-4">
        <div className="bg-white rounded-xl p-8 max-w-md w-full text-center">
          <p className="text-red-500">Lien de réinitialisation invalide.</p>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b0f1a] px-4">
        <div className="bg-white rounded-xl p-8 max-w-md w-full text-center">
          <h2 className="text-xl font-bold mb-2">Mot de passe mis à jour</h2>
          <p className="text-gray-600 text-sm">Redirection vers la connexion...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0b0f1a] px-4">
      <form onSubmit={handleSubmit} className="bg-white rounded-xl p-8 max-w-md w-full">
        <h2 className="text-xl font-bold mb-1">Nouveau mot de passe</h2>
        <p className="text-gray-600 text-sm mb-6">Choisissez un nouveau mot de passe.</p>

        <label className="text-sm font-medium">Nouveau mot de passe</label>
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full border rounded-md px-3 py-2 mt-1 mb-4"
        />

        <label className="text-sm font-medium">Confirmer le mot de passe</label>
        <input
          type="password"
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className="w-full border rounded-md px-3 py-2 mt-1 mb-4"
        />

        {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-indigo-600 text-white rounded-md py-2 font-medium disabled:opacity-60"
        >
          {loading ? "Mise à jour..." : "Réinitialiser le mot de passe"}
        </button>
      </form>
    </div>
  );
}