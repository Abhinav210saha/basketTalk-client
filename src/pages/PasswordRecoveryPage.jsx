import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../services/api";

export default function PasswordRecoveryPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");
    if (token && password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setBusy(true);
    try {
      const result = token
        ? await api("/auth/password/reset", { method: "POST", body: JSON.stringify({ token, password }) })
        : await api("/auth/password/forgot", { method: "POST", body: JSON.stringify({ email }) });
      setMessage(result.message || "Done");
      if (token) { setPassword(""); setConfirmPassword(""); }
    } catch (err) {
      setError(err.message || "Could not complete the request");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="center">
      <form className="auth" onSubmit={submit}>
        <h2>{token ? "Set a new password" : "Reset your password"}</h2>
        <p>{token ? "Choose a new password for your BasketTalk account." : "Enter the email address linked to your account. We will email a one-use reset link."}</p>
        {error ? <p className="errorText">{error}</p> : null}
        {message ? <p className="successText">{message}</p> : null}
        {!token ? (
          <input type="email" autoComplete="email" placeholder="Account email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        ) : (
          <>
            <input type="password" autoComplete="new-password" placeholder="New password (at least 8 characters)" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} required />
            <input type="password" autoComplete="new-password" placeholder="Confirm new password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} minLength={8} required />
          </>
        )}
        <button type="submit" disabled={busy}>{busy ? "Please wait..." : token ? "Update password" : "Send reset link"}</button>
        <p className="switchText"><Link to="/login">Back to login</Link></p>
      </form>
    </main>
  );
}
