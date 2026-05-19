/*
  # MemTube Schema

  1. New Tables
    - `channels` - AI video creator channels with memory config
    - `channel_memories` - Stored memory snapshots for channels
    - `assets` - Uploaded assets (logo, video, audio, scripts)
    - `production_runs` - Video production task runs
    - `agent_logs` - Per-agent decision logs within a run
    - `verifiable_assets` - Walrus blob references for published content

  2. Security
    - RLS enabled on all tables
    - Public read for demo purposes (anon can read all)
    - Anon can insert for demo purposes
*/

-- Channels
CREATE TABLE IF NOT EXISTS channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  tone text NOT NULL DEFAULT 'Educational',
  audience text NOT NULL DEFAULT '',
  forbidden_terms text[] NOT NULL DEFAULT '{}',
  visual_style text NOT NULL DEFAULT 'dark UI, annotated screenshots',
  wallet_address text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE channels ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read channels"
  ON channels FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Anyone can insert channels"
  ON channels FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Anyone can update channels"
  ON channels FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- Channel Memories
CREATE TABLE IF NOT EXISTS channel_memories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id uuid NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
  blob_id text NOT NULL DEFAULT '',
  learned_concepts integer NOT NULL DEFAULT 0,
  active_sources integer NOT NULL DEFAULT 0,
  audit_confidence integer NOT NULL DEFAULT 0,
  summary text NOT NULL DEFAULT '',
  raw_manifest jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE channel_memories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read memories"
  ON channel_memories FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Anyone can insert memories"
  ON channel_memories FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Assets
CREATE TABLE IF NOT EXISTS assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id uuid NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT '',
  type text NOT NULL DEFAULT 'file',
  blob_id text NOT NULL DEFAULT '',
  size_bytes bigint NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE assets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read assets"
  ON assets FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Anyone can insert assets"
  ON assets FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Production Runs
CREATE TABLE IF NOT EXISTS production_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id uuid NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '',
  objective text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  size_bytes bigint NOT NULL DEFAULT 0,
  manifest_blob_id text NOT NULL DEFAULT '',
  script_blob_id text NOT NULL DEFAULT '',
  subtitle_blob_id text NOT NULL DEFAULT '',
  storyboard_blob_id text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now(),
  completed_at timestamptz
);

ALTER TABLE production_runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read runs"
  ON production_runs FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Anyone can insert runs"
  ON production_runs FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Anyone can update runs"
  ON production_runs FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- Agent Logs
CREATE TABLE IF NOT EXISTS agent_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id uuid NOT NULL REFERENCES production_runs(id) ON DELETE CASCADE,
  agent_name text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  message text NOT NULL DEFAULT '',
  blob_id text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE agent_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read agent logs"
  ON agent_logs FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Anyone can insert agent logs"
  ON agent_logs FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Anyone can update agent logs"
  ON agent_logs FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

-- Verifiable Assets (Walrus blobs)
CREATE TABLE IF NOT EXISTS verifiable_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id uuid NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
  run_id uuid REFERENCES production_runs(id) ON DELETE SET NULL,
  name text NOT NULL DEFAULT '',
  blob_id text NOT NULL DEFAULT '',
  asset_type text NOT NULL DEFAULT 'file',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE verifiable_assets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read verifiable assets"
  ON verifiable_assets FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Anyone can insert verifiable assets"
  ON verifiable_assets FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);
