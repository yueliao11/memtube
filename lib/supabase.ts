import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Channel = {
  id: string;
  name: string;
  description: string;
  tone: string;
  audience: string;
  forbidden_terms: string[];
  visual_style: string;
  wallet_address: string;
  created_at: string;
};

export type ChannelMemory = {
  id: string;
  channel_id: string;
  blob_id: string;
  learned_concepts: number;
  active_sources: number;
  audit_confidence: number;
  summary: string;
  raw_manifest: Record<string, unknown>;
  memory_version: number;
  parent_blob_id: string;
  patch_count: number;
  created_at: string;
};

export type Asset = {
  id: string;
  channel_id: string;
  name: string;
  type: string;
  blob_id: string;
  size_bytes: number;
  created_at: string;
};

export type ProductionRun = {
  id: string;
  channel_id: string;
  title: string;
  objective: string;
  status: 'pending' | 'generating' | 'completed' | 'failed';
  size_bytes: number;
  manifest_blob_id: string;
  script_blob_id: string;
  subtitle_blob_id: string;
  storyboard_blob_id: string;
  created_at: string;
  completed_at: string | null;
};

export type AgentLog = {
  id: string;
  run_id: string;
  agent_name: string;
  status: 'pending' | 'generating' | 'success' | 'failed';
  message: string;
  blob_id: string;
  sort_order: number;
  created_at: string;
};

export type VerifiableAsset = {
  id: string;
  channel_id: string;
  run_id: string | null;
  name: string;
  blob_id: string;
  asset_type: string;
  created_at: string;
};

export type MemoryPatch = {
  id: string;
  channel_id: string;
  run_id: string | null;
  author_agent: string;
  patch_blob_id: string;
  patch_hash: string;
  status: 'pending' | 'applied' | 'rejected';
  learned_rules: Array<{ rule: string; source: string; confidence: number }>;
  summary: string;
  applied_at: string | null;
  created_at: string;
};

export type WorkflowCheckpoint = {
  id: string;
  run_id: string;
  agent_name: string;
  step_label: string;
  checkpoint_blob_id: string;
  checkpoint_hash: string;
  context_snapshot: Record<string, unknown>;
  is_resumable: boolean;
  created_at: string;
};
