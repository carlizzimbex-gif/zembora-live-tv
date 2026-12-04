"use client";

import { FormEvent, useEffect, useState } from "react";
import { User } from "@supabase/supabase-js";
import { getSupabaseClient } from "../../lib/supabase";

export default function AuthPanel({ onAuth }: { onAuth: (user: User | null, role: string) => void }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState("viewer");
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const client = getSupabaseClient();
    if (!client) return;
    void client.auth.getSession().then(({ data }) => {
      const current = data.session?.user ?? null;
      setUser(current);
      if (current) void client.from("profiles").select("role").eq("id", current.id).single().then(({ data: profile }) => {
        const nextRole = profile?.role || "viewer"; setRole(nextRole); onAuth(current, nextRole);
      });
      else onAuth(null, "viewer");
    });
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      const current = session?.user ?? null;
      setUser(current);
      if (!current) { setRole("viewer"); onAuth(null, "viewer"); return; }
      void client.from("profiles").select("role").eq("id", current.id).single().then(({ data: profile }) => {
        const nextRole = profile?.role || "viewer"; setRole(nextRole); onAuth(current, nextRole);
      });
    });
    return () => listener.subscription.unsubscribe();
  }, [onAuth]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const client = getSupabaseClient();
    if (!client) { setMessage("Supabase não configurado. Define NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY."); return; }
    setBusy(true); setMessage("");
    try {
      const result = mode === "signin"
        ? await client.auth.signInWithPassword({ email, password })
        : await client.auth.signUp({ email, password });
      if (result.error) throw result.error;
      setMessage(mode === "signup" ? "Conta criada. Confirma o email se a confirmação estiver ativa." : "Sessão iniciada.");
      if (mode === "signin") setOpen(false);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Falha de autenticação."); }
    finally { setBusy(false); }
  }

  async function signOut() { const client = getSupabaseClient(); if (client) await client.auth.signOut(); setUser(null); setRole("viewer"); onAuth(null, "viewer"); }
  if (user) return <div className="auth-panel"><span className="muted">{role === "admin" ? "Administrator" : "Viewer"}</span><button className="sign-in" onClick={signOut}>Sign out</button></div>;
  return <div className="auth-panel"><button className="sign-in" onClick={() => setOpen(!open)}>Sign in</button>{open && <form className="auth-form" onSubmit={submit}><b>{mode === "signin" ? "Sign in to Zembora" : "Create viewer account"}</b><p>Viewers can watch, like and comment. Uploading and broadcasting are reserved for the administrator.</p><label>Email<input type="email" required value={email} onChange={e => setEmail(e.target.value)}/></label><label>Password<input type="password" required minLength={6} value={password} onChange={e => setPassword(e.target.value)}/></label><div className="auth-actions"><button className="primary" type="submit" disabled={busy}>{busy ? "Please wait..." : mode === "signin" ? "Sign in" : "Register"}</button><button className="secondary" type="button" onClick={() => setMode(mode === "signin" ? "signup" : "signin")}>{mode === "signin" ? "Register" : "Sign in"}</button></div>{message && <span className="auth-error">{message}</span>}</form>}</div>;
}
