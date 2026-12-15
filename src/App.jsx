import { useState, useEffect, useCallback } from "react";
import { api, setOnUnauthorized } from "./api";
import Admin from "./Admin.jsx";
import Evaluator from "./Evaluator.jsx";
import "./styles.css";

const saved = () => { try { return JSON.parse(localStorage.getItem("auth")); } catch { return null; } };

export default function App() {
  const [auth, setAuth] = useState(saved);
  const logout = useCallback(() => { localStorage.removeItem("auth"); setAuth(null); }, []);
  useEffect(() => { setOnUnauthorized(logout); }, [logout]);

  if (!auth) return <AuthPage onAuth={(a) => { localStorage.setItem("auth", JSON.stringify(a)); setAuth(a); }} />;

  // Role-based views: the role comes from the server's login response (and is enforced again by the API).
  return (
    <div className="wrap">
      <header>
        <h1>Evaluation Management</h1>
        <div className="who">{auth.name} <span className="badge">{auth.role}</span> <button className="ghost" onClick={logout}>Log out</button></div>
      </header>
      {auth.role === "ADMIN" ? <Admin token={auth.token} /> : <Evaluator token={auth.token} />}
    </div>
  );
}

function AuthPage({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [f, setF] = useState({ name: "", email: "", password: "", role: "EVALUATOR", adminKey: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setErr(""); setBusy(true);
    try {
      const body = mode === "login" ? { email: f.email, password: f.password } : { ...f, adminKey: f.adminKey || null };
      onAuth(await api("/auth/" + mode, { method: "POST", body }));
    } catch (ex) { setErr(ex.message); } finally { setBusy(false); }
  }

  return (
    <div className="auth">
      <h1>Evaluation Management</h1>
      <form onSubmit={submit}>
        <h2>{mode === "login" ? "Log in" : "Create an account"}</h2>
        {mode === "register" && <label>Name<input required value={f.name} onChange={set("name")} /></label>}
        <label>Email<input required type="email" value={f.email} onChange={set("email")} /></label>
        <label>Password<input required type="password" minLength={6} value={f.password} onChange={set("password")} /></label>
        {mode === "register" && (
          <>
            <label>Role
              <select value={f.role} onChange={set("role")}><option value="EVALUATOR">Evaluator</option><option value="ADMIN">Admin</option></select>
            </label>
            {f.role === "ADMIN" && <label>Admin key (only if your server requires one)<input value={f.adminKey} onChange={set("adminKey")} /></label>}
          </>
        )}
        {err && <p className="err">{err}</p>}
        <button disabled={busy}>{mode === "login" ? "Log in" : "Register"}</button>
        <p className="muted">
          {mode === "login" ? "New here? " : "Already registered? "}
          <a href="#" onClick={(e) => { e.preventDefault(); setErr(""); setMode(mode === "login" ? "register" : "login"); }}>
            {mode === "login" ? "Create an account" : "Log in"}
          </a>
        </p>
      </form>
    </div>
  );
}
