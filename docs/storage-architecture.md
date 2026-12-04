# Zembora Media Storage

## Goals
Keep the user's original media on their own internal and external disks, while making selected titles available to viewers on the public internet.

## Desktop local archive
The Electron desktop application uses a privileged main-process file service exposed through a narrow preload bridge. The renderer never receives unrestricted Node.js or filesystem access.

The first implementation lets an administrator choose a folder on any mounted disk and scans common video formats. The next iteration persists a local SQLite catalog containing:
- stable media ID
- original file path and filename
- size, duration, checksum and modification time
- disk volume identity / display label
- scan and availability state
- optional remote provider asset/playback IDs

A path is not a durable identity: drive letters can change and removable drives can be disconnected. Revalidate the volume and file before playback, copying or publishing. Do not automatically delete catalog entries when a disk is offline.

## Suggested folder layout
ZemboraMedia/
  Library/Films/
  Library/TV/Series/Season-01/
  Library/MusicVideos/
  Library/Programs/
  Recordings/Live/
  Exports/
  Backups/

Allow separate destinations on internal and external drives. Keep app settings/catalog in the user's application data directory, not inside a removable drive.

## Publishing workflow
1. Select an item from the local archive.
2. Confirm the user has distribution rights and select Publish.
3. Request a direct upload URL from the server/provider.
4. Upload the selected file to the streaming provider (resumable upload where supported).
5. Track processing/webhook status and playback readiness.
6. Publish metadata and playback reference to the app.
7. Keep the original file untouched on the local disk.

The browser/mobile apps must never attempt to read arbitrary paths on the administrator's PC. They use authenticated APIs and provider playback URLs only.

## Reliability
- Show disk online/offline and free space.
- Warn before external disk removal during active copy/upload.
- Use temporary files and atomic rename for copies.
- Never delete source media after a successful upload unless the admin explicitly requests it.
- Back up the local catalog and configuration separately from the media archive.

## Rights and compliance
Only publish films, television programs and music for which the channel owner has the necessary distribution/broadcast rights. A local archive does not itself grant public streaming rights.
