import { createContext, useCallback, useContext, useMemo, useState } from "react";

const ToastContext = createContext();

const TOAST_TIMEOUT = 3000;

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const push = useCallback((message, type = "info") => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => removeToast(id), TOAST_TIMEOUT);
  }, [removeToast]);

  const value = useMemo(() => ({
    push,
    success: (message) => push(message, "success"),
    error: (message) => push(message, "error"),
    info: (message) => push(message, "info")
  }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <section className="appToastStack" aria-live="polite" aria-label="Notifications">
        {toasts.map((toast) => (
          <article key={toast.id} className={`appToast ${toast.type}`}>
            <p>{toast.message}</p>
          </article>
        ))}
      </section>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
};
