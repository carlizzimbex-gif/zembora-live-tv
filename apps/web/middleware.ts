import { NextResponse } from "next/server";
import { clerkMiddleware } from "@clerk/nextjs/server";

// Keep the public channel available while production Clerk credentials are not
// configured. Once both keys exist, Clerk middleware protects/authenticates
// requests normally.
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
