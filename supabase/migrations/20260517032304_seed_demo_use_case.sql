/*
  # Demo Use Case Seed Data — Sui DeFi Radar Channel

  ## Summary
  Populates the existing "Sui DeFi Radar" channel with a rich demo dataset
  covering all 6 new features: Memory Diff, Run Resume, Multi-Agent Memory
  Inspector, Model Portability, Content Provenance, and Access Control.

  ## Changes

  ### 1. channel_memories — update memory version + patch tracking
  - Set memory_version = 2, patch_count = 3, parent_blob_id for the existing memory row

  ### 2. production_runs — backfill model_provider + memory_version_at_start
  - Run A (aaaaaaaa): OpenAI GPT-4.1, memory v1
  - Run B (bbbbbbbb): Anthropic Claude, memory v2 (currently generating)
  - Run C (cccccccc): Mock Local Model, memory v1

  ### 3. agent_logs — add 5 agents with memory_reads/memory_writes for all 3 runs

  ### 4. workflow_checkpoints — 3 checkpoints per completed run + 2 for generating run

  ### 5. memory_patches — update existing + add a third applied patch

  ### 6. verifiable_assets — add demo assets for the completed run

  ### 7. content_packages — add published package for run C
*/

-- ── 1. Update channel memory to v2 ──────────────────────────────────────────
UPDATE channel_memories
SET
  memory_version  = 2,
  patch_count     = 3,
  parent_blob_id  = 'walrus_0xMEM_v1_a1b2c3d4e5f6a7b8',
  blob_id         = 'walrus_0xMEM_v2_f6e5d4c3b2a19870',
  learned_concepts = 47,
  active_sources  = 8,
  audit_confidence = 94,
  summary         = 'Memory v2: Expanded DeFi protocol knowledge with DeepBook CLOB mechanics, Sui object model, and compliance rules learned from 3 production runs. 3 patches applied, 1 pending review.',
  raw_manifest    = '{
    "version": 2,
    "channel": "Sui DeFi Radar",
    "topics": ["DeepBook CLOB", "Sui Object Model", "DeFi Liquidity", "Walrus Storage"],
    "style_guide": { "tone": "Educational", "forbidden": ["guaranteed APY", "risk-free", "100x"] },
    "learned_rules": [
      { "rule": "Avoid guaranteed-return language in DeFi explainers", "confidence": 0.95 },
      { "rule": "Always include risk disclaimer at end of script", "confidence": 0.98 },
      { "rule": "Use visual metaphors for CLOB order matching", "confidence": 0.87 }
    ],
    "walrus_blob": "walrus_0xMEM_v2_f6e5d4c3b2a19870",
    "parent_blob": "walrus_0xMEM_v1_a1b2c3d4e5f6a7b8"
  }'::jsonb
WHERE channel_id = '11111111-1111-1111-1111-111111111111';

-- ── 2. Backfill production_runs with model_provider + memory_version ─────────
UPDATE production_runs
SET model_provider = 'OpenAI GPT-4.1', memory_version_at_start = 1
WHERE id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

UPDATE production_runs
SET
  model_provider = 'Anthropic Claude',
  memory_version_at_start = 2,
  objective = 'Analyze DeepBook V3 liquidity mechanics and explain the intent-based order matching system for intermediate DeFi users. Include script, storyboard, subtitles and compliance check.'
WHERE id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

UPDATE production_runs
SET model_provider = 'Mock Local Model', memory_version_at_start = 1
WHERE id = 'cccccccc-cccc-cccc-cccc-cccccccccccc';

-- ── 3. Agent logs — run A (full success, 5 agents) ───────────────────────────
-- Delete existing sparse logs for run A, replace with full set
DELETE FROM agent_logs WHERE run_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

INSERT INTO agent_logs (run_id, agent_name, status, message, blob_id, sort_order, memory_reads, memory_writes) VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Research Agent',    'success',    'Extracted Sui object model fundamentals from 6 sources, indexed 12 whitepapers.', 'walrus_0xRES_a1b2c3d4e5f6aa01', 1, '["channel_profile","asset_library"]',          '["research_notes"]'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Script Agent',      'success',    'Generated 90-second explainer script with 4 acts. Applied style_guide from memory.', 'walrus_0xSCR_a1b2c3d4e5f6aa02', 2, '["research_notes","style_guide","learned_feedback"]', '["draft_script"]'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Storyboard Agent',  'success',    'Created 4-frame storyboard matching script acts. Visual style: low-poly neon grid.', 'walrus_0xSBD_a1b2c3d4e5f6aa03', 3, '["draft_script","visual_style"]',              '["storyboard_frames"]'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Compliance Agent',  'success',    'Removed 1 claim ("guaranteed throughput"). Added disclaimer. Generated memory patch.', 'walrus_0xCMP_a1b2c3d4e5f6aa04', 4, '["draft_script","compliance_rules"]',           '["compliance_report","memory_patch"]'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Publisher Agent',   'success',    'Packaged 5 artifacts. Manifest uploaded to Walrus. Ready for Sui publish.', 'walrus_0xPUB_a1b2c3d4e5f6aa05', 5, '["all_artifacts"]',                            '["package_manifest"]');

-- Agent logs — run B (currently generating, 2 done, 1 active, 2 pending)
DELETE FROM agent_logs WHERE run_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

INSERT INTO agent_logs (run_id, agent_name, status, message, blob_id, sort_order, memory_reads, memory_writes) VALUES
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Research Agent',    'success',    'Indexed DeepBook V3 docs, 4 community audit reports, and on-chain TVL data.', 'walrus_0xRES_b1b2c3d4e5f6bb01', 1, '["channel_profile","asset_library"]',          '["research_notes"]'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Script Agent',      'success',    'Draft script complete: 120 seconds, 5 acts. Intent-based order metaphor used.', 'walrus_0xSCR_b1b2c3d4e5f6bb02', 2, '["research_notes","style_guide","learned_feedback"]', '["draft_script"]'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Storyboard Agent',  'generating', 'Generating 6 keyframes from script. Applying visual_style from Memory v2...', 'walrus_0xSBD_b1b2c3d4e5f6bb03', 3, '["draft_script","visual_style"]',              '["storyboard_frames"]'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Compliance Agent',  'pending',    'Pending storyboard completion...', '', 4, '["draft_script","compliance_rules"]',           '["compliance_report","memory_patch"]'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Publisher Agent',   'pending',    'Final staging...', '', 5, '["all_artifacts"]',                            '["package_manifest"]');

-- Agent logs — run C (completed, mock local model)
DELETE FROM agent_logs WHERE run_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc';

INSERT INTO agent_logs (run_id, agent_name, status, message, blob_id, sort_order, memory_reads, memory_writes) VALUES
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Research Agent',    'success',    'Parsed weekly DeFi TVL data from 3 aggregators. Memory portability verified with local model.', 'walrus_0xRES_c1b2c3d4e5f6cc01', 1, '["channel_profile","asset_library"]',          '["research_notes"]'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Script Agent',      'success',    'Generated 75-second TVL recap script. Reused style_guide from Walrus memory — same context, different model.', 'walrus_0xSCR_c1b2c3d4e5f6cc02', 2, '["research_notes","style_guide","learned_feedback"]', '["draft_script"]'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Storyboard Agent',  'success',    'Created 3-frame storyboard. Chart-style visualization for TVL data.', 'walrus_0xSBD_c1b2c3d4e5f6cc03', 3, '["draft_script","visual_style"]',              '["storyboard_frames"]'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Compliance Agent',  'success',    'No violations detected. Disclaimer present. Memory patch skipped — no new rules learned.', 'walrus_0xCMP_c1b2c3d4e5f6cc04', 4, '["draft_script","compliance_rules"]',           '["compliance_report","memory_patch"]'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Publisher Agent',   'success',    'Package ready. All 4 artifact blobs verified on Walrus.', 'walrus_0xPUB_c1b2c3d4e5f6cc05', 5, '["all_artifacts"]',                            '["package_manifest"]');

-- ── 4. Workflow checkpoints ───────────────────────────────────────────────────
DELETE FROM workflow_checkpoints WHERE run_id IN (
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  'cccccccc-cccc-cccc-cccc-cccccccccccc'
);

INSERT INTO workflow_checkpoints (run_id, agent_name, step_label, checkpoint_blob_id, checkpoint_hash, context_snapshot, is_resumable, created_at) VALUES
  -- Run A checkpoints
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Research Agent',   'research_complete',   'walrus_0xCKPT_aa_research_001',   'sha256:a1b2c3d4e5f6', '{"topics":["Sui Objects","CLOB"],"sources":12,"memory_version":1}'::jsonb, true, NOW() - INTERVAL '5 days 3 hours'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Script Agent',     'draft_script_saved',  'walrus_0xCKPT_aa_script_002',     'sha256:b2c3d4e5f6a7', '{"word_count":280,"scenes":4,"memory_version":1}'::jsonb,                 true, NOW() - INTERVAL '5 days 2 hours'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Compliance Agent', 'compliance_reviewed', 'walrus_0xCKPT_aa_compliance_003', 'sha256:c3d4e5f6a7b8', '{"issues_found":1,"issues_resolved":1,"memory_patch_generated":true}'::jsonb, true, NOW() - INTERVAL '5 days 1 hour'),
  -- Run B checkpoints (in-progress run, 2 done so far)
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Research Agent',   'research_complete',   'walrus_0xCKPT_bb_research_001',   'sha256:d4e5f6a7b8c9', '{"topics":["DeepBook V3","Intent Orders"],"sources":8,"memory_version":2}'::jsonb, true, NOW() - INTERVAL '2 hours'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Script Agent',     'draft_script_saved',  'walrus_0xCKPT_bb_script_002',     'sha256:e5f6a7b8c9d0', '{"word_count":360,"scenes":5,"model":"claude-sonnet","memory_version":2}'::jsonb, true, NOW() - INTERVAL '1 hour'),
  -- Run C checkpoints
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Research Agent',   'research_complete',   'walrus_0xCKPT_cc_research_001',   'sha256:f6a7b8c9d0e1', '{"topics":["TVL","DeFi Rankings"],"sources":3,"model":"mock-local","memory_version":1}'::jsonb, true, NOW() - INTERVAL '3 days 4 hours'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Script Agent',     'draft_script_saved',  'walrus_0xCKPT_cc_script_002',     'sha256:a7b8c9d0e1f2', '{"word_count":210,"scenes":3,"portability_verified":true}'::jsonb,             true, NOW() - INTERVAL '3 days 3 hours'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Compliance Agent', 'compliance_reviewed', 'walrus_0xCKPT_cc_compliance_003', 'sha256:b8c9d0e1f2a3', '{"issues_found":0,"memory_patch_generated":false}'::jsonb,                    true, NOW() - INTERVAL '3 days 2 hours');

-- ── 5. Memory patches — add a third (applied) patch from run A ────────────────
-- Update existing patches to have proper metadata
UPDATE memory_patches
SET
  learned_rules = '[{"rule":"Avoid guaranteed-return language in DeFi explainers","source":"Run A compliance review","confidence":0.95}]'::jsonb,
  summary = 'Patch v1→v2: Compliance Agent (Run A) flagged guaranteed-return language. Rule added to memory.',
  status = 'applied',
  applied_at = NOW() - INTERVAL '5 days'
WHERE channel_id = '11111111-1111-1111-1111-111111111111'
  AND status = 'applied'
  AND author_agent = 'Compliance Agent';

-- Insert patch from run C (applied, trivial)
INSERT INTO memory_patches (channel_id, run_id, author_agent, patch_blob_id, patch_hash, status, learned_rules, summary, applied_at, created_at)
SELECT
  '11111111-1111-1111-1111-111111111111',
  'cccccccc-cccc-cccc-cccc-cccccccccccc',
  'Compliance Agent',
  'walrus_0xPCH_cc_v1_trivial',
  'sha256:trivial_no_new_rules',
  'applied',
  '[]'::jsonb,
  'Patch run C: No new compliance rules learned. Memory unchanged.',
  NOW() - INTERVAL '3 days',
  NOW() - INTERVAL '3 days'
WHERE NOT EXISTS (
  SELECT 1 FROM memory_patches WHERE run_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'
);

-- ── 6. Verifiable assets — run A published artifacts ─────────────────────────
INSERT INTO verifiable_assets (channel_id, run_id, name, blob_id, asset_type, created_at)
SELECT '11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', name, blob_id, asset_type, created_at
FROM (VALUES
  ('Sui Objects Script',       'walrus_0xSCR_a1b2c3d4e5f6aa02', 'script',     NOW() - INTERVAL '5 days'),
  ('Sui Objects Storyboard',   'walrus_0xSBD_a1b2c3d4e5f6aa03', 'storyboard', NOW() - INTERVAL '5 days'),
  ('Sui Objects Subtitles',    'walrus_0xSUB_a1b2c3d4e5f6aa06', 'subtitle',   NOW() - INTERVAL '5 days'),
  ('Sui Objects Compliance Log','walrus_0xCMP_a1b2c3d4e5f6aa04','compliance', NOW() - INTERVAL '5 days'),
  ('Sui Objects Thumbnail',    'walrus_0xTHM_a1b2c3d4e5f6aa07', 'thumbnail',  NOW() - INTERVAL '5 days')
) AS t(name, blob_id, asset_type, created_at)
WHERE NOT EXISTS (
  SELECT 1 FROM verifiable_assets WHERE run_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' LIMIT 1
);

-- ── 7. Content package for run A ─────────────────────────────────────────────
INSERT INTO content_packages (channel_id, run_id, title, description, manifest_blob_id, script_blob_id, subtitle_blob_id, storyboard_blob_id, thumbnail_blob_id, video_blob_id, decision_log_blob_id, on_chain_version, created_at)
SELECT
  '11111111-1111-1111-1111-111111111111',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'Introduction to Sui Objects',
  'Educational explainer on Sui object model, ownership, and transfer mechanics for DeFi developers.',
  'walrus_0xMFT_a1b2c3d4e5f6aa08',
  'walrus_0xSCR_a1b2c3d4e5f6aa02',
  'walrus_0xSUB_a1b2c3d4e5f6aa06',
  'walrus_0xSBD_a1b2c3d4e5f6aa03',
  'walrus_0xTHM_a1b2c3d4e5f6aa07',
  'walrus_0xVID_a1b2c3d4e5f6aa09',
  'walrus_0xCMP_a1b2c3d4e5f6aa04',
  2,
  NOW() - INTERVAL '4 days 23 hours'
WHERE NOT EXISTS (
  SELECT 1 FROM content_packages WHERE run_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' LIMIT 1
);
