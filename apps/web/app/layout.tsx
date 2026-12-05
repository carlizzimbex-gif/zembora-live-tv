import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Zembora Live TV",
  description: "Your channel. Your content. Broadcast everywhere."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // The client AuthPanel uses the public key to decide whether to render Clerk hooks.
  // Keep the provider condition identical; the server secret is not needed by ClerkProvider.
  const clerkConfigured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

  return (
    <html lang="en">
      <body>{clerkConfigured ? <ClerkProvider>{children}</ClerkProvider> : children}</body>
    </html>
  );
}
