// Sui blockchain integration for MemTube
// Uses @mysten/sui SDK for real transaction building and @mysten/dapp-kit for wallet.

import { Transaction } from '@mysten/sui/transactions';

export const PACKAGE_ID = process.env.NEXT_PUBLIC_SUI_PACKAGE_ID ?? '';
export const CLOCK_ID = '0x0000000000000000000000000000000000000000000000000000000000000006';
export const SUI_TESTNET_RPC = 'https://fullnode.testnet.sui.io:443';
export const SUI_EXPLORER_BASE = 'https://suiexplorer.com';

// ─── Explorer URL helpers ────────────────────────────────────────────────────

export function explorerObjectUrl(objectId: string): string {
  return `${SUI_EXPLORER_BASE}/object/${objectId}?network=testnet`;
}

export function explorerTxUrl(digest: string): string {
  return `${SUI_EXPLORER_BASE}/txblock/${digest}?network=testnet`;
}

export function explorerAddressUrl(address: string): string {
  return `${SUI_EXPLORER_BASE}/address/${address}?network=testnet`;
}

export function shortenAddress(addr: string): string {
  if (!addr || addr.length < 10) return addr;
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export function shortenObjectId(id: string): string {
  if (!id || id.length < 10) return id;
  return `${id.slice(0, 8)}...${id.slice(-6)}`;
}

// ─── Blob ID helpers ─────────────────────────────────────────────────────────

// Generates a plausible Walrus blob ID placeholder while real Walrus SDK is not integrated.
export function fakeWalrusBlobId(prefix: string): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const hex = Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
  return `walrus_0x${prefix.slice(0, 4).toUpperCase()}_${hex}`;
}

// ─── Crypto helpers ──────────────────────────────────────────────────────────

export async function hashContent(content: string): Promise<{ hex: string; bytes: number[] }> {
  const encoder = new TextEncoder();
  const data = encoder.encode(content);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return { hex, bytes: hashArray };
}

export function hexToBytes(hex: string): number[] {
  const clean = hex.startsWith('0x') ? hex.slice(2) : hex;
  const bytes: number[] = [];
  for (let i = 0; i < clean.length; i += 2) {
    bytes.push(parseInt(clean.slice(i, i + 2), 16));
  }
  return bytes;
}

// ─── Manifest builders ───────────────────────────────────────────────────────

export function buildMemoryManifest(params: {
  channelName: string;
  tone: string;
  audience: string;
  visualStyle: string;
  forbiddenClaims: string[];
  historicalAssets?: Array<{ type: string; blob_id: string; hash: string }>;
}): string {
  return JSON.stringify({
    schema: 'memtube.memory.v1',
    channel: {
      name: params.channelName,
      tone: params.tone,
      audience: params.audience,
      style: {
        visual: params.visualStyle,
        cta: 'learn more, no investment advice',
      },
    },
    rules: {
      forbidden_claims: params.forbiddenClaims,
      required_disclaimers: ['This is educational content, not financial advice.'],
    },
    historical_assets: params.historicalAssets ?? [],
    created_at: new Date().toISOString(),
  }, null, 2);
}

export function buildPackageManifest(params: {
  title: string;
  channelId: string;
  runId: string;
  memoryBlobId: string;
  memoryHash: string;
  scriptBlobId: string;
  storyboardBlobId: string;
  subtitlesBlobId: string;
  thumbnailBlobId: string;
  videoBlobId: string;
  decisionLogBlobId: string;
}): string {
  return JSON.stringify({
    schema: 'memtube.package.v1',
    title: params.title,
    channel_id: params.channelId,
    run_id: params.runId,
    memory_snapshot: { blob_id: params.memoryBlobId, hash: params.memoryHash },
    artifacts: {
      script: { blob_id: params.scriptBlobId, content_type: 'text/markdown' },
      storyboard: { blob_id: params.storyboardBlobId, content_type: 'application/json' },
      subtitles: { blob_id: params.subtitlesBlobId, content_type: 'text/vtt' },
      thumbnail: { blob_id: params.thumbnailBlobId, content_type: 'image/png' },
      video: { blob_id: params.videoBlobId, content_type: 'video/mp4' },
      decision_log: { blob_id: params.decisionLogBlobId, content_type: 'application/json' },
    },
    published_at: new Date().toISOString(),
  }, null, 2);
}

export function buildRunLog(params: {
  runId: string;
  agents: Array<{ name: string; summary: string; outputBlob?: string }>;
}): string {
  return JSON.stringify({
    schema: 'memtube.run.v1',
    run_id: params.runId,
    agents: params.agents.map(a => ({
      name: a.name,
      output_blob: a.outputBlob ?? '',
      summary: a.summary,
    })),
    completed_at: new Date().toISOString(),
  }, null, 2);
}

// ─── Real Transaction builders ───────────────────────────────────────────────
// These return Transaction objects ready to be signed via useSignAndExecuteTransaction.

export function buildCreateChannelTx(params: {
  name: string;
  description: string;
  memoryBlobId: string;
  memoryHashBytes: number[];
}): Transaction {
  const tx = new Transaction();
  tx.moveCall({
    target: `${PACKAGE_ID}::channel::create_channel`,
    arguments: [
      tx.pure.string(params.name),
      tx.pure.string(params.description),
      tx.pure.string(params.memoryBlobId),
      tx.pure.vector('u8', params.memoryHashBytes),
      tx.object(CLOCK_ID),
    ],
  });
  return tx;
}

export function buildCreateRunTx(params: {
  channelObjectId: string;
  promptBlobId: string;
  promptHashBytes: number[];
}): Transaction {
  const tx = new Transaction();
  tx.moveCall({
    target: `${PACKAGE_ID}::run::create_run`,
    arguments: [
      tx.object(params.channelObjectId),
      tx.pure.string(params.promptBlobId),
      tx.pure.vector('u8', params.promptHashBytes),
      tx.object(CLOCK_ID),
    ],
  });
  return tx;
}

export function buildPublishPackageTx(params: {
  channelObjectId: string;
  runObjectId: string;
  title: string;
  description: string;
  manifestBlobId: string;
  manifestHashBytes: number[];
  scriptBlobId: string;
  subtitleBlobId: string;
  storyboardBlobId: string;
  thumbnailBlobId: string;
  videoBlobId: string;
  decisionLogBlobId: string;
}): Transaction {
  const tx = new Transaction();
  tx.moveCall({
    target: `${PACKAGE_ID}::package::publish_package`,
    arguments: [
      tx.object(params.channelObjectId),
      tx.object(params.runObjectId),
      tx.pure.string(params.title),
      tx.pure.string(params.description),
      tx.pure.string(params.manifestBlobId),
      tx.pure.vector('u8', params.manifestHashBytes),
      tx.pure.string(params.scriptBlobId),
      tx.pure.string(params.subtitleBlobId),
      tx.pure.string(params.storyboardBlobId),
      tx.pure.string(params.thumbnailBlobId),
      tx.pure.string(params.videoBlobId),
      tx.pure.string(params.decisionLogBlobId),
      tx.object(CLOCK_ID),
    ],
  });
  return tx;
}

// ─── PTB display code generators (for UI preview) ───────────────────────────

export function buildCreateChannelPTB(params: {
  name: string;
  description: string;
  memoryBlobId: string;
  memoryHashHex: string;
}): string {
  const pkgId = PACKAGE_ID || '<PACKAGE_ID>';
  return `const tx = new Transaction();
tx.moveCall({
  target: "${pkgId}::channel::create_channel",
  arguments: [
    tx.pure.string("${params.name}"),
    tx.pure.string("${params.description}"),
    tx.pure.string("${params.memoryBlobId}"),
    tx.pure.vector('u8', hexToBytes("${params.memoryHashHex}")),
    tx.object(CLOCK_ID),
  ],
});
// Sign and execute:
// const result = await signAndExecuteTransaction({ transaction: tx });`;
}

export function buildCreateRunPTB(params: {
  channelObjectId: string;
  promptBlobId: string;
  promptHashHex: string;
}): string {
  const pkgId = PACKAGE_ID || '<PACKAGE_ID>';
  return `const tx = new Transaction();
tx.moveCall({
  target: "${pkgId}::run::create_run",
  arguments: [
    tx.object("${params.channelObjectId}"),
    tx.pure.string("${params.promptBlobId}"),
    tx.pure.vector('u8', hexToBytes("${params.promptHashHex}")),
    tx.object(CLOCK_ID),
  ],
});`;
}

export function buildPublishPackagePTB(params: {
  channelObjectId: string;
  runObjectId: string;
  title: string;
  description: string;
  manifestBlobId: string;
  manifestHashHex: string;
  scriptBlobId: string;
  subtitleBlobId: string;
  storyboardBlobId: string;
  thumbnailBlobId: string;
  videoBlobId: string;
  decisionLogBlobId: string;
}): string {
  const pkgId = PACKAGE_ID || '<PACKAGE_ID>';
  return `const tx = new Transaction();
tx.moveCall({
  target: "${pkgId}::package::publish_package",
  arguments: [
    tx.object("${params.channelObjectId}"),
    tx.object("${params.runObjectId}"),
    tx.pure.string("${params.title}"),
    tx.pure.string("${params.description}"),
    tx.pure.string("${params.manifestBlobId}"),
    tx.pure.vector('u8', hexToBytes("${params.manifestHashHex}")),
    tx.pure.string("${params.scriptBlobId}"),
    tx.pure.string("${params.subtitleBlobId}"),
    tx.pure.string("${params.storyboardBlobId}"),
    tx.pure.string("${params.thumbnailBlobId}"),
    tx.pure.string("${params.videoBlobId}"),
    tx.pure.string("${params.decisionLogBlobId}"),
    tx.object(CLOCK_ID),
  ],
});`;
}
