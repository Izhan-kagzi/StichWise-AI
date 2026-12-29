import { useState } from "react";
import { Link, useNavigate, usePageTitle } from "../router.jsx";
import { login, register } from "../lib/auth.js";

function AuthForm({ isNew }) {
  usePageTitle(isNew ? "Create account" : "Log in");
  const navigate = useNavigate();
  const [error, setError] = useState(""), [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    setBusy(true); setError("");
    try {
      if (isNew) await register(d.name, d.email, d.password); else await login(d.email, d.password);
      navigate("/profile");
    } catch (err) { setError(err.message); setBusy(false); }
  }
  const field = (name, label, type, auto, extra) => <label>{label}<input name={name} type={type} autoComplete={auto} required {...extra} /></label>;
  return (
    <div className="auth container">
      <div className="auth-card">
        <aside className="auth-side">
          <h2>{isNew ? "Cut with confidence." : "Welcome back."}</h2>
          <p>Keep your wishlist and calculation collections together.</p>
        </aside>
        <form className="auth-form" onSubmit={submit} key={String(isNew)}>
          <h1>{isNew ? "Create a new account" : "Log in"}</h1>
          {isNew && field("name", "Name", "text", "name")}
          {field("email", "Email", "email", "email")}
          {field("password", "Password", "password", isNew ? "new-password" : "current-password", isNew ? { minLength: 8 } : {})}
          {error && <p className="auth-error" role="alert">{error}</p>}
          <button className="btn btn-primary" disabled={busy}>{isNew ? "Create account" : "Log in"}</button>
          <p>{isNew ? <>Have an account? <Link to="/login">Log in</Link></> : <>New here? <Link to="/register">Create a new account</Link></>}</p>
        </form>
      </div>
    </div>
  );
}
export const Login = () => <AuthForm isNew={false} />;
export const Register = () => <AuthForm isNew />;
