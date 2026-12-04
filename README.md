# Zembora Live TV

A broadcast-style, admin-controlled streaming platform for web, Windows, Android and iOS.

## Product rules
- Only the owner/admin can create live broadcasts, upload/publish videos, and schedule programs.
- Registered viewers can watch, like and comment.
- Viewers cannot upload media, broadcast, DM, or chat with each other.
- Promotion requests go to the administration; acceptance and commercial terms are admin-controlled.

## Monorepo
- `apps/web`: Next.js viewer experience and admin studio.
- `apps/desktop`: Electron Windows desktop app and local media library manager.
- `apps/mobile`: Expo app for Android and iOS.
- `supabase`: database schema and security policies.
- `docs`: architecture and operations.

## Local-first media archive
The Windows desktop app can index media on internal and removable/external disks. It stores file paths and metadata in its local catalog; it does not copy large media files into GitHub or the app database. Removable disks are detected as online/offline, and missing files are never silently deleted.

Local disks are the original archive. To make a video available to viewers anywhere, the admin explicitly publishes it to a streaming provider/CDN (Mux adapter planned). The app must show upload/processing status and retain the local original. A disconnected external disk cannot serve its local-only files until reconnected or published to the streaming service.

## Development
Requires Node.js 20+ and npm. Run `npm install`, then `npm run dev:web`. Desktop packaging is built separately with `npm run build:desktop`. Mobile uses Expo.

## Security
Never commit secrets. Configure Supabase and video-provider credentials through environment variables. Admin privileges must be enforced server-side and with database RLS, never trusted from client-supplied role fields.

## Status
Initial architecture scaffold. Live ingest, provider credentials, production database, mobile builds, and Windows installer still require configuration and testing.
