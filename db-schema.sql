-- ZEMBORA LIVE TV · Neon PostgreSQL
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS app_users (clerk_user_id text PRIMARY KEY,email text,display_name text,role text NOT NULL DEFAULT 'viewer' CHECK(role IN ('viewer','admin')),created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS media (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),title text NOT NULL,description text NOT NULL DEFAULT '',media_type text NOT NULL CHECK(media_type IN ('movie','episode','music','clip','recording','other')),status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','processing','published','archived')),thumbnail_url text,playback_id text,storage_key text,duration_seconds integer,created_by text NOT NULL,published_at timestamptz,created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS live_streams (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),title text NOT NULL,description text NOT NULL DEFAULT '',status text NOT NULL DEFAULT 'scheduled' CHECK(status IN ('scheduled','live','ended')),mux_live_stream_id text,playback_id text,started_at timestamptz,ended_at timestamptz,created_by text NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS programs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),title text NOT NULL,description text NOT NULL DEFAULT '',media_id uuid REFERENCES media(id) ON DELETE SET NULL,starts_at timestamptz NOT NULL,ends_at timestamptz,status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','cancelled')),created_by text NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS comments (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),media_id uuid REFERENCES media(id) ON DELETE CASCADE,live_stream_id uuid REFERENCES live_streams(id) ON DELETE CASCADE,user_id text NOT NULL,body text NOT NULL CHECK(char_length(body) BETWEEN 1 AND 2000),created_at timestamptz NOT NULL DEFAULT now(),CHECK ((media_id IS NOT NULL)::int + (live_stream_id IS NOT NULL)::int = 1));
CREATE TABLE IF NOT EXISTS likes (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),media_id uuid REFERENCES media(id) ON DELETE CASCADE,live_stream_id uuid REFERENCES live_streams(id) ON DELETE CASCADE,user_id text NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),CHECK ((media_id IS NOT NULL)::int + (live_stream_id IS NOT NULL)::int = 1));
CREATE UNIQUE INDEX IF NOT EXISTS likes_media_user_unique ON likes(media_id,user_id) WHERE media_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS likes_live_user_unique ON likes(live_stream_id,user_id) WHERE live_stream_id IS NOT NULL;
CREATE TABLE IF NOT EXISTS promotion_requests (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id text NOT NULL,contact_name text NOT NULL,contact_email text NOT NULL DEFAULT '',contact_phone text NOT NULL DEFAULT '',promotion_type text NOT NULL DEFAULT 'Other',description text NOT NULL,content_url text,status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','reviewing','approved','rejected')),created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS media_publication_idx ON media(status,published_at DESC);
CREATE INDEX IF NOT EXISTS programs_schedule_idx ON programs(status,starts_at);
CREATE INDEX IF NOT EXISTS comments_media_idx ON comments(media_id,created_at);
CREATE INDEX IF NOT EXISTS promotion_user_idx ON promotion_requests(user_id,created_at DESC);

-- Operational extensions added for the Zembora administrator workspace.
ALTER TABLE app_users ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended'));
ALTER TABLE comments ADD COLUMN IF NOT EXISTS moderation_status text NOT NULL DEFAULT 'visible' CHECK (moderation_status IN ('visible','hidden'));
ALTER TABLE media ADD COLUMN IF NOT EXISTS storage_url text;
ALTER TABLE media ADD COLUMN IF NOT EXISTS storage_provider text;
ALTER TABLE media ADD COLUMN IF NOT EXISTS file_size_bytes bigint;
CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id text NOT NULL,
  action text NOT NULL,
  target_type text NOT NULL,
  target_id text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_logs_created_at_idx ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS comments_created_at_idx ON comments(created_at DESC);
CREATE INDEX IF NOT EXISTS app_users_created_at_idx ON app_users(created_at DESC);
