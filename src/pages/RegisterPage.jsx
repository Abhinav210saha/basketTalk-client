import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

export default function RegisterPage() {
  const { register } = useAuth();
  const { success, error: toastError } = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await register(form.name, form.email, form.phone, form.password);
      success("Account created successfully");
      navigate("/");
    } catch (err) {
      setError(err.message);
      toastError(err.message || "Registration failed");
    }
  };

  return (
    <main className="center">
      <form className="auth" onSubmit={submit}>
        <h2>Create account</h2>
        {error && <p className="errorText">{error}</p>}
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
        <input
          placeholder="Password"
          type="password"
          required
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        <button type="submit">Register</button>
        <p className="switchText">
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </form>
    </main>
  );
}
