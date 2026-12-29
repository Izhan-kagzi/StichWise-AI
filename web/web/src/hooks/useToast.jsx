import { createContext, useCallback, useContext, useRef, useState } from "react";

const ToastCtx = createContext(() => {});

export function ToastProvider({ children }) {
  const [msg, setMsg] = useState("");
  const timer = useRef(0);
  const show = useCallback((t) => {
    setMsg(t);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(""), 2600);
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div className="toast-wrap no-print" aria-live="polite" role="status">{msg ? <div className="toast">{msg}</div> : null}</div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);
