import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { useToast } from "../context/ToastContext";

export default function AuthPage() {
  const { login, register } = useAuth();
  const { success, error: toastError } = useToast();
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", identifier: "", email: "", phone: "", password: "" });
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      if (mode === "login") {
        await login(form.identifier, form.password);
      } else {
        await register(form.name, form.email, form.phone, form.password);
      }
      success(mode === "login" ? "Logged in successfully" : "Account created successfully");
      navigate("/");
    } catch (err) {
      setError(err.message);
      toastError(err.message || "Authentication failed");
    }
  };

  return (
    <main className="center">
      <form className="auth" onSubmit={submit}>
        <h2>{mode === "login" ? "Welcome back" : "Create account"}</h2>
        {error && <p className="errorText">{error}</p>}

        {mode === "register" && (
          <>
            <input
              placeholder="Name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <input
              placeholder="Email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <input
              placeholder="Phone number"
              required
              value={form.phone}
              maxLength={14}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </>
        )}

        {mode === "login" && (
          <input
            placeholder="Email or phone"
            required
            value={form.identifier}
            onChange={(e) => setForm({ ...form, identifier: e.target.value })}
          />
        )}

        <input
          placeholder="Password"
          type="password"
          required
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />

        <button type="submit">{mode === "login" ? "Login" : "Register"}</button>
        <p className="switchText" onClick={() => setMode(mode === "login" ? "register" : "login")}>
          Switch to {mode === "login" ? "Register" : "Login"}
        </p>
      </form>
    </main>
  );
}
