import { createContext, useContext, useEffect, useState } from "react";
import { api } from "../services/api";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = async () => {
    try {
      const data = await api("/auth/me");
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (localStorage.getItem("gcc_token")) refreshMe();
    else setLoading(false);
  }, []);

  const login = async (identifier, password) => {
    const data = await api("/auth/login", { method: "POST", body: JSON.stringify({ identifier, password }) });
    localStorage.setItem("gcc_token", data.token);
    setUser(data.user);
  };

  const register = async (name, email, phone, password) => {
    const data = await api("/auth/register", { method: "POST", body: JSON.stringify({ name, email, phone, password }) });
    localStorage.setItem("gcc_token", data.token);
    setUser(data.user);
  };

  const logout = () => {
    localStorage.removeItem("gcc_token");
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
