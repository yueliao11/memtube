/*
  # Add On-Chain Tracking Tables

  ## New Tables
  - `channel_objects` - Tracks Sui Channel objects (object ID, owner wallet, tx digest)
  - `production_runs_onchain` - Links DB production runs to on-chain ProductionRun objects
  - `content_packages` - Tracks published ContentPackage Sui objects
  - `walrus_blobs` - Registry of all Walrus blob uploads

  ## Changes to existing tables
  - `channels`: add `sui_object_id`, `tx_digest`, `wallet_address` columns
  - `production_runs`: add `sui_object_id`, `prompt_blob_id`, `prompt_hash`, `run_log_blob_id` columns

  ## Security
  - RLS enabled on all new tables
  - Public read/insert for demo (anon access)
*/

-- Walrus blob registry
CREATE TABLE IF NOT EXISTS walrus_blobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  blob_id text NOT NULL UNIQUE,
  filename text NOT NULL DEFAULT '',
  content_type text NOT NULL DEFAULT 'application/octet-stream',
  size_bytes bigint NOT NULL DEFAULT 0,
  hash text NOT NULL DEFAULT '',
  schema_type text NOT NULL DEFAULT '',
  channel_id uuid REFERENCES channels(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE walrus_blobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read walrus blobs"
  ON walrus_blobs FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Anyone can insert walrus blobs"
  ON walrus_blobs FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Add on-chain columns to channels
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'channels' AND column_name = 'sui_object_id') THEN
    ALTER TABLE channels ADD COLUMN sui_object_id text NOT NULL DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'channels' AND column_name = 'tx_digest') THEN
    ALTER TABLE channels ADD COLUMN tx_digest text NOT NULL DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'channels' AND column_name = 'memory_hash') THEN
    ALTER TABLE channels ADD COLUMN memory_hash text NOT NULL DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'channels' AND column_name = 'memory_blob_id') THEN
    ALTER TABLE channels ADD COLUMN memory_blob_id text NOT NULL DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'channels' AND column_name = 'latest_package_sui_id') THEN
    ALTER TABLE channels ADD COLUMN latest_package_sui_id text NOT NULL DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'channels' AND column_name = 'on_chain_version') THEN
    ALTER TABLE channels ADD COLUMN on_chain_version integer NOT NULL DEFAULT 0;
  END IF;
END $$;

-- Add on-chain columns to production_runs
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'production_runs' AND column_name = 'sui_object_id') THEN
    ALTER TABLE production_runs ADD COLUMN sui_object_id text NOT NULL DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'production_runs' AND column_name = 'tx_digest') THEN
    ALTER TABLE production_runs ADD COLUMN tx_digest text NOT NULL DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'production_runs' AND column_name = 'prompt_blob_id') THEN
    ALTER TABLE production_runs ADD COLUMN prompt_blob_id text NOT NULL DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'production_runs' AND column_name = 'prompt_hash') THEN
    ALTER TABLE production_runs ADD COLUMN prompt_hash text NOT NULL DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'production_runs' AND column_name = 'run_log_blob_id') THEN
    ALTER TABLE production_runs ADD COLUMN run_log_blob_id text NOT NULL DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'production_runs' AND column_name = 'run_log_hash') THEN
    ALTER TABLE production_runs ADD COLUMN run_log_hash text NOT NULL DEFAULT '';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'production_runs' AND column_name = 'on_chain_status') THEN
    ALTER TABLE production_runs ADD COLUMN on_chain_status integer NOT NULL DEFAULT 0;
  END IF;
END $$;

-- Content packages table (on-chain published packages)
CREATE TABLE IF NOT EXISTS content_packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id uuid NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
  run_id uuid NOT NULL REFERENCES production_runs(id) ON DELETE CASCADE,
  sui_object_id text NOT NULL DEFAULT '',
  tx_digest text NOT NULL DEFAULT '',
  title text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  manifest_blob_id text NOT NULL DEFAULT '',
  manifest_hash text NOT NULL DEFAULT '',
  script_blob_id text NOT NULL DEFAULT '',
  subtitle_blob_id text NOT NULL DEFAULT '',
  storyboard_blob_id text NOT NULL DEFAULT '',
  thumbnail_blob_id text NOT NULL DEFAULT '',
  video_blob_id text NOT NULL DEFAULT '',
  decision_log_blob_id text NOT NULL DEFAULT '',
  on_chain_version integer NOT NULL DEFAULT 1,
  publisher_address text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE content_packages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read content packages"
  ON content_packages FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Anyone can insert content packages"
  ON content_packages FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Anyone can update content packages"
  ON content_packages FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- Seed demo content package for the completed run
INSERT INTO content_packages (
  channel_id, run_id, sui_object_id, tx_digest,
  title, description,
  manifest_blob_id, manifest_hash,
  script_blob_id, subtitle_blob_id, storyboard_blob_id,
  thumbnail_blob_id, video_blob_id, decision_log_blob_id,
  on_chain_version, publisher_address
) VALUES (
  '11111111-1111-1111-1111-111111111111',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  '0x8a92d4f3b2c1e5a6d7f8e9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0',
  'CmZxKpBqRsYuWvTnMjHgFdEaLiOkNhGbPfQeVwXtAs',
  'Introduction to Sui Objects',
  'A clear 90-second explainer for DeFi newcomers on Sui Object model.',
  'walrus_0x8a92...3b12_manifest',
  'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2',
  'walrus_0x8a92...3b12_script',
  'walrus_0x8a92...3b12_subs',
  'walrus_0x8a92...3b12_board',
  'walrus_0x8a92...3b12_thumb',
  'walrus_0x8a92...3b12_video',
  'walrus_0x8a92...3b12_decisions',
  2,
  '0x4f2...a9c'
) ON CONFLICT DO NOTHING;

-- Seed walrus blobs for demo
INSERT INTO walrus_blobs (blob_id, filename, content_type, size_bytes, hash, schema_type, channel_id)
VALUES
  ('walrus_0xMEM...492AX', 'memory_manifest.json', 'application/json', 4096, 'sha256:mem...', 'memtube.memory.v1', '11111111-1111-1111-1111-111111111111'),
  ('walrus_0x8a92...3b12_script', 'script.md', 'text/markdown', 8192, 'sha256:scr...', 'memtube.artifact.script', '11111111-1111-1111-1111-111111111111'),
  ('walrus_0x8a92...3b12_subs', 'subtitles.vtt', 'text/vtt', 2048, 'sha256:sub...', 'memtube.artifact.subtitles', '11111111-1111-1111-1111-111111111111'),
  ('walrus_0x8a92...3b12_board', 'storyboard.json', 'application/json', 16384, 'sha256:brd...', 'memtube.artifact.storyboard', '11111111-1111-1111-1111-111111111111'),
  ('walrus_0x8a92...3b12_decisions', 'decision_log.json', 'application/json', 3072, 'sha256:dec...', 'memtube.artifact.decision_log', '11111111-1111-1111-1111-111111111111'),
  ('walrus_0x8a92...3b12_manifest', 'content_package_manifest.json', 'application/json', 6144, 'sha256:mfst...', 'memtube.package.v1', '11111111-1111-1111-1111-111111111111')
ON CONFLICT (blob_id) DO NOTHING;

-- Update the demo channel with sui object id
UPDATE channels SET
  sui_object_id = '0xd4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5',
  tx_digest = 'HkLmNpQrStUvWxYzAbCdEfGhIjKlMnOpQrStUvWxYz',
  memory_blob_id = 'walrus_0xMEM...492AX',
  memory_hash = 'sha256:a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2',
  on_chain_version = 3
WHERE id = '11111111-1111-1111-1111-111111111111';
