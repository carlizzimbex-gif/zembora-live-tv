# Zembora Live TV

A broadcast-style, admin-controlled streaming platform for web, Windows, Android and iOS.

## Product rules
- Only the owner/admin can create live broadcasts, upload/publish videos, and schedule programs.
- Registered viewers can watch, like and comment.
- Viewers cannot upload media, broadcast, DM, or chat with each other.
- Promotion requests go to the administration; acceptance and commercial terms are admin-controlled.

## Monorepo
- `apps/web`: Next.js viewer experience and media-library dashboard.
- `apps/desktop`: Electron Windows desktop app and local media library manager.
- `apps/mobile`: Expo app for Android and iOS.
- `supabase`: database schema and security policies.
- `docs`: architecture and operations.

## Local-first media archive
The desktop app detects mounted Windows volumes, reports total/free capacity, lets the administrator choose a library root, creates a standard Zembora folder tree, and scans common video formats. The scanner does not modify or delete originals. The planned 1 TB external disk is detected when connected; its drive letter is not hard-coded.

The workstation snapshot supplied on 4 December 2026 showed C: 188 GB total / 15.3 GB free and D: 49.6 GB total / 41 GB free. Re-check capacity at runtime; do not rely on these historical values. Prefer the external 1 TB disk for bulk media once connected, and avoid filling C:.

Local disks are the original archive. To make a video available to viewers anywhere, the admin explicitly publishes it to a streaming provider/CDN (Mux adapter planned). The browser/mobile apps must use authenticated APIs and provider playback URLs, never arbitrary paths on the administrator's PC.

## Supabase setup
1. Create a dedicated Supabase project for Zembora Live TV.
2. Run `supabase/schema.sql` in the SQL editor.
3. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in the web deployment environment. The anon key is public by design; never expose the service-role key in the browser.
4. Create the owner account using the sign-in panel. Then run the trusted admin promotion SQL in `supabase/schema.sql`, replacing `YOUR_ADMIN_EMAIL` with the owner email.
5. Viewer signups are always assigned the viewer role. Only a trusted database administrator can promote an account.

## Development
Requires Node.js 20+ and npm. Run `npm install`, then `npm run dev:web`. Desktop packaging is built separately with `npm run build:desktop`. Mobile uses Expo.

## Security and release readiness
Never commit secrets. Configure Supabase and video-provider credentials through environment variables. Admin privileges must be enforced server-side and with database RLS, never trusted from client-supplied role fields. The media-library UI is an implementation step, not a completed production authentication boundary. Before public release, protect every studio operation with verified admin authentication and server-side authorization, then test the desktop preload/IPC boundary.

## Deployment
The Vercel project is linked to this GitHub repository. Production alias: https://zembora-live-tv-levy-0ed7.vercel.app. The first deployment is being built; later pushes to `main` deploy automatically.

## Current implementation status
- Implemented: initial web channel shell, Windows Electron shell, local volume discovery, folder selection, safe media scanning, folder-tree creation, initial Supabase schema.
- Implemented in code: viewer auth UI, published-content feed, comments/likes UI, promotion request form, mobile viewer auth and schedule shell. These require a dedicated configured Supabase project before they can work online.
- Still required: dedicated Supabase project and credentials, admin catalog/schedule CRUD, safe copy/move and backup jobs, Mux upload/live integration, real playback, mobile content playback and end-to-end testing, Windows installer build.
- No live stream or public video publishing is active until provider credentials and backend integration are configured.
