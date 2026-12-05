"use client";

import { useEffect } from "react";
import { SignInButton, SignUpButton, UserButton, useUser } from "@clerk/nextjs";

export default function AuthPanel({ onAuth }: { onAuth: (user: { id: string } | null, role: string) => void }) {
  const { isLoaded, isSignedIn, user } = useUser();
  const role = user?.publicMetadata?.role === "admin" ? "admin" : "viewer";

  useEffect(() => {
    if (!isLoaded) return;
    onAuth(isSignedIn && user ? { id: user.id } : null, role);
  }, [isLoaded, isSignedIn, user, role, onAuth]);

  if (!isLoaded) return <div className="auth-panel"><span className="muted">Loading account…</span></div>;
  if (isSignedIn) return <div className="auth-panel"><span className="muted">{role === "admin" ? "Administrator" : "Viewer"}</span><UserButton /></div>;
  return <div className="auth-panel"><SignInButton mode="modal"><button className="sign-in">Sign in</button></SignInButton><SignUpButton mode="modal"><button className="sign-in">Register</button></SignUpButton></div>;
}
