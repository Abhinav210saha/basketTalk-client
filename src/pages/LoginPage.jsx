import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function LoginPage() {
  const { login } = useAuth();
  const { success, error: toastError } = useToast();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await login(identifier, password);
      success("Logged in successfully");
      navigate("/");
    } catch (err) {
      setError(err.message);
      toastError(err.message || "Login failed");
    }
  };

  return (
    <main className="center">
      <form className="auth" onSubmit={submit}>
        <h2>Welcome back</h2>
        {error && <p className="errorText">{error}</p>}
        <input
          placeholder="Email or phone"
          required
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
        />
        <input
          placeholder="Password"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button type="submit">Login</button>
        <p className="switchText"><Link to="/forgot-password">Forgot password?</Link></p>
        <p className="switchText">
          New user? <Link to="/register">Create account</Link>
        </p>
      </form>
    </main>
  );
}
