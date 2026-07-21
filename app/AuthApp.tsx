"use client";

import { FormEvent, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import DashboardClient from "./DashboardClient";

type Role = "admin" | "librarian" | "user";
type Mode = "signin" | "signup" | "forgot";

export default function AuthApp() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<Mode>("signin");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => { setUser(data.user); setLoading(false); });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => { setUser(session?.user ?? null); setLoading(false); });
    return () => data.subscription.unsubscribe();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage(""); setLoading(true);
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    if (mode === "forgot") {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
      setLoading(false); resetError ? setError(resetError.message) : setMessage("Password reset instructions have been sent."); return;
    }
    if (mode === "signup") {
      const role = String(form.get("role") ?? "user") as Role;
      const { data, error: signupError } = await supabase.auth.signUp({ email, password, options: { data: { role }, emailRedirectTo: window.location.origin } });
      setLoading(false);
      if (signupError) setError(signupError.message);
      else if (!data.session) setMessage("Check your email and verify your account, then sign in.");
      return;
    }
    const { error: signinError } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false); if (signinError) setError(signinError.message);
  }

  async function signOut() { await supabase.auth.signOut({ scope: "local" }); setMode("signin"); }

  if (loading && !user) return <div className="auth-page"><div className="auth-card loading-card"><span className="auth-logo">N</span><h1>Opening Northstar...</h1><p>Checking your secure session.</p></div></div>;
  if (user) {
    const selected = user.user_metadata?.role;
    const role: Role = selected === "admin" || selected === "librarian" || selected === "user" ? selected : "user";
    return <DashboardClient accountRole={role} onSignOut={signOut}/>;
  }

  return <main className="auth-page landing-page"><section className="auth-hero"><div className="auth-brand"><span className="auth-logo">N</span><span>Northstar Library</span></div><p className="auth-kicker">One library. Three focused workspaces.</p><h1>{mode === "signup" ? "Create your library account." : mode === "forgot" ? "Reset your password." : "Welcome back to Northstar."}</h1><p className="auth-copy">Use any valid email address. Your personal details stay private and are never displayed on the dashboard.</p><form className="email-auth-form" onSubmit={submit}><label>Email address<input type="email" name="email" placeholder="you@example.com" autoComplete="email" required/></label>{mode !== "forgot" && <label>Password<input type="password" name="password" placeholder="At least 8 characters" minLength={8} autoComplete={mode === "signup" ? "new-password" : "current-password"} required/></label>}{mode === "signup" && <fieldset><legend>Choose your role</legend><div className="role-options">{(["admin","librarian","user"] as Role[]).map(role => <label key={role}><input type="radio" name="role" value={role} defaultChecked={role === "user"}/><span><strong>{role === "user" ? "Member" : role[0].toUpperCase()+role.slice(1)}</strong><small>{role === "admin" ? "Manage branches and staff" : role === "librarian" ? "Manage circulation and catalog" : "Borrow and discover books"}</small></span></label>)}</div></fieldset>}{error && <p className="auth-error">{error}</p>}{message && <p className="auth-success">{message}</p>}<button className="auth-submit" disabled={loading}>{loading ? "Please wait..." : mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link"}</button></form><div className="auth-mode-links">{mode !== "signin" && <button onClick={() => {setMode("signin");setError("");setMessage("");}}>Sign in</button>}{mode !== "signup" && <button onClick={() => {setMode("signup");setError("");setMessage("");}}>Create account</button>}{mode === "signin" && <button onClick={() => {setMode("forgot");setError("");setMessage("");}}>Forgot password?</button>}</div></section><section className="auth-role-preview">{[["Admin","Manage people, branches, reports, and system access."],["Librarian","Handle circulation, cataloging, members, and daily tasks."],["Member","Borrow, reserve, renew, and discover your next book."]].map((item,index) => <article key={item[0]}><span>0{index+1}</span><h2>{item[0]}</h2><p>{item[1]}</p></article>)}</section></main>;
}
