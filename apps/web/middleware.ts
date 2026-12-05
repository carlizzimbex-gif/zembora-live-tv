import { NextResponse } from "next/server";
import { clerkMiddleware } from "@clerk/nextjs/server";

// Preview authentication uses a dedicated Clerk Development instance.
// Production stays public until a domain-owned Clerk Production instance is configured.
// If either key is absent, keep public channel routes available without a fake session.
const clerkConfigured = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
  process.env.CLERK_SECRET_KEY
);

const middleware = clerkConfigured
  ? clerkMiddleware()
  : () => NextResponse.next();

export default middleware;

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)"
  ]
};
