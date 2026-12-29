import { useState } from "react";
import { Link, useNavigate, usePageTitle } from "../router.jsx";
import { login, register } from "../lib/auth.js";

function StitchMark() {
  return <span className="auth-brand-mark" aria-hidden="true"><svg viewBox="0 0 40 40"><path d="M8 29 27 10l5 5-19 19z"/><path d="m13 24 4 4m2-10 4 4m2-10 4 4"/></svg></span>;
}

function AuthForm({ isNew }) {
  usePageTitle(isNew ? "Create account" : "Log in");
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    if (isNew && d.password !== d.confirmPassword) {
      setError("Your passwords don't match.");
      return;
    }
    setBusy(true); setError("");
    try {
      if (isNew) {
        await register(d.name, d.email, d.password);
        navigate("/profile");
      } else {
        await login(d.email, d.password);
        navigate(d.email.trim().toLowerCase() === "admin@stichwise.com" ? "/admin" : "/profile");
      }
    } catch (err) { setError(err.message || "Something went wrong. Please try again."); setBusy(false); }
  }

  return (
    <main className="auth-modern">
      <section className="auth-modern-card">
        <aside className="auth-modern-visual">
          <Link to="/" className="auth-modern-brand"><StitchMark/><span>StitchWise <b>AI</b></span></Link>
          <div className="auth-visual-copy">
            <span className="auth-eyebrow">THE SMARTER WAY TO TAILOR</span>
            <h2>Every great fit<br/>starts with <em>you.</em></h2>
            <p>Your tailoring workspace, thoughtfully organised. Save your work, keep your ideas close, and create with confidence.</p>
          </div>
          <div className="auth-visual-art" aria-hidden="true">
            <div className="auth-art-ring auth-art-ring-one"/><div className="auth-art-ring auth-art-ring-two"/>
            <div className="auth-art-card"><span className="auth-art-line"/><span className="auth-art-line short"/><div className="auth-art-stitch">✳</div><span className="auth-art-caption">MADE TO FIT</span></div>
            <span className="auth-art-spark spark-one">✦</span><span className="auth-art-spark spark-two">✧</span>
          </div>
          <div className="auth-visual-footer"><span>DESIGNED FOR THE DETAILS</span><span>01 — 02</span></div>
        </aside>

        <div className="auth-modern-panel">
          <div className="auth-mobile-brand"><Link to="/" className="auth-modern-brand"><StitchMark/><span>StitchWise <b>AI</b></span></Link></div>
          <div className="auth-form-wrap">
            <div className="auth-form-heading">
              <span className="auth-eyebrow">{isNew ? "YOUR JOURNEY BEGINS" : "GOOD TO HAVE YOU BACK"}</span>
              <h1>{isNew ? "Create your account" : "Welcome back"}</h1>
              <p>{isNew ? "Set up your free account and make it yours." : "Log in to pick up right where you left off."}</p>
            </div>
            <div className="auth-switch" aria-label="Account access">
              <Link to="/login" className={!isNew ? "active" : ""} aria-current={!isNew ? "page" : undefined}>Log in</Link>
              <Link to="/register" className={isNew ? "active" : ""} aria-current={isNew ? "page" : undefined}>Create account</Link>
            </div>
            <form className="auth-modern-form" onSubmit={submit}>
              {isNew && <label>Full name<input name="name" type="text" placeholder="Your name" autoComplete="name" required maxLength={80}/></label>}
              <label>Email address<input name="email" type="email" placeholder="you@example.com" autoComplete="email" required/></label>
              <label>Password<span className="auth-password-wrap"><input name="password" type={showPassword ? "text" : "password"} placeholder={isNew ? "At least 8 characters" : "Enter your password"} autoComplete={isNew ? "new-password" : "current-password"} minLength={isNew ? 8 : undefined} required/><button type="button" className="auth-show-password" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? "Hide" : "Show"}</button></span></label>
              {isNew && <label>Confirm password<input name="confirmPassword" type={showPassword ? "text" : "password"} placeholder="Enter your password again" autoComplete="new-password" minLength={8} required/></label>}
              {error && <p className="auth-modern-error" role="alert">{error}</p>}
              <button className="auth-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : isNew ? "Create my account" : "Log in to StitchWise"}<span aria-hidden="true">→</span></button>
            </form>
            <p className="auth-terms">{isNew ? <>By creating an account, you agree to our <Link to="/terms">Terms</Link> and <Link to="/privacy">Privacy Policy</Link>.</> : <>Your tailoring workspace is waiting for you.</>}</p>
          </div>
          <div className="auth-panel-footer"><span>© {new Date().getFullYear()} StitchWise AI</span><Link to="/">Back to home ↗</Link></div>
        </div>
      </section>
    </main>
  );
}

export const Login = () => <AuthForm isNew={false}/>;
export const Register = () => <AuthForm isNew/>;