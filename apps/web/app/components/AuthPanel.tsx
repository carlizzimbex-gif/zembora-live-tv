"use client";

import { useEffect } from "react";
import { SignInButton, SignUpButton, UserButton, useUser } from "@clerk/nextjs";

export default function AuthPanel({ onAuth }: { onAuth: (user: { id: string } | null, role: string) => void }) {
  const clerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY);

  if (!clerkConfigured) {
    return <div className="auth-panel"><span className="muted">Account sign-in setup pending</span></div>;
  }

  return <ClerkAuthPanel onAuth={onAuth} />;
}

function ClerkAuthPanel({ onAuth }: { onAuth: (user: { id: string } | null, role: string) => void }) {
  const { isLoaded, isSignedIn, user } = useUser();

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn || !user) { onAuth(null, "viewer"); return; }
    let active = true;
    fetch("/api/me", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => { if (active) onAuth({ id: user.id }, data?.user?.role === "admin" ? "admin" : "viewer"); })
      .catch(() => { if (active) onAuth({ id: user.id }, "viewer"); });
    return () => { active = false; };
  }, [isLoaded, isSignedIn, user, onAuth]);

  if (!isLoaded) return <div className="auth-panel"><span className="muted">Loading account…</span></div>;
  if (isSignedIn) return <div className="auth-panel"><span className="muted">Signed in</span><UserButton /></div>;
  return <div className="auth-panel"><SignInButton mode="modal"><button className="sign-in">Sign in</button></SignInButton><SignUpButton mode="modal"><button className="sign-in">Register</button></SignUpButton></div>;
}
