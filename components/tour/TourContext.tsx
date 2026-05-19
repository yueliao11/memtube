'use client';

import { createContext, useContext, useState, useCallback, useEffect } from 'react';

export type TourStep = {
  id: string;
  target: string; // CSS selector or data-tour attribute value
  title: string;
  description: string;
  placement?: 'top' | 'bottom' | 'left' | 'right' | 'center';
  action?: string; // optional CTA label
  actionHref?: string;
  tag?: string; // feature badge label
};

export const TOUR_STEPS: TourStep[] = [
  {
    id: 'welcome',
    target: '',
    title: 'Welcome to MemTube',
    description: 'MemTube is a verifiable memory workspace for AI creator agents. Agent memory is persisted on Walrus decentralized storage and anchored to the Sui blockchain — enabling shared context and provenance across models and runs. This guide walks you through 6 core features.',
    placement: 'center',
    action: 'Start Tour',
  },
  {
    id: 'sidebar-nav',
    target: '[data-tour="sidebar-nav"]',
    title: 'Main Navigation',
    description: 'The left sidebar covers all workspaces: Dashboard for an overview, Memory Space to manage agent memory and diffs, Assets to browse Walrus-stored blobs, Workflow to monitor multi-agent pipelines, and Settings for system configuration.',
    placement: 'right',
  },
  {
    id: 'new-channel',
    target: '[data-tour="new-channel"]',
    title: 'Create a Channel — Memory Root Object',
    description: 'A channel is the root object of a memory workspace. When created, the system generates a memory manifest, uploads it to Walrus, then calls create_channel() on Sui to anchor the hash — making memory tamper-proof and independently verifiable.',
    placement: 'right',
    action: 'Create Channel',
    actionHref: '/channel/new',
    tag: 'Basics',
  },
  {
    id: 'wallet-connect',
    target: '[data-tour="wallet-connect"]',
    title: 'Connect Your Sui Wallet',
    description: 'Once connected, all on-chain operations — creating channels, starting runs, publishing content packages, and setting collaborator permissions — are submitted to Sui testnet via PTB (Programmable Transaction Block), producing an immutable on-chain record.',
    placement: 'bottom',
  },
  {
    id: 'dashboard-memory',
    target: '[data-tour="dashboard-memory"]',
    title: 'Agent Memory Snapshot',
    description: 'Shows the shared memory state of your primary channel: learned concept count, active data sources, memory version number, and cumulative patch count. All data is stored as JSON on Walrus and hash-anchored to Sui — any agent can read the same context.',
    placement: 'bottom',
    tag: 'Memory',
  },
  {
    id: 'memory-diff',
    target: '[data-tour="memory-diff"]',
    title: 'Memory Diff — Track Every Change',
    description: 'The Diff view in Memory Space lets you inspect what changed between memory versions: which agent wrote which rule, at what confidence, and the corresponding Patch Blob ID. Pending patches can be applied or rejected in one click, forming a complete memory audit trail.',
    placement: 'center',
    action: 'Open Memory Space',
    actionHref: '/memory',
    tag: 'Memory Diff',
  },
  {
    id: 'model-portability',
    target: '[data-tour="workflow-new"]',
    title: 'Model Portability — Cross-Model Memory',
    description: 'When creating a new run you can select any model provider (OpenAI GPT-4.1, Anthropic Claude, local model). The memory format stored on Walrus is model-agnostic — switching models never loses historical context. The same memory blob works across all providers.',
    placement: 'right',
    action: 'New Run',
    actionHref: '/workflow/new',
    tag: 'Model Portability',
  },
  {
    id: 'dashboard-runs',
    target: '[data-tour="dashboard-runs"]',
    title: 'Multi-Agent Pipeline — Shared Memory R/W',
    description: 'Each production run maps to 5 AI agents working sequentially: Research → Script → Storyboard → Compliance → Publisher. Each agent declares which memory keys it reads and which it writes, producing a fully auditable Memory Access log.',
    placement: 'left',
    action: 'View Runs',
    actionHref: '/workflow',
    tag: 'Multi-Agent',
  },
  {
    id: 'run-checkpoint',
    target: '',
    title: 'Run Resume — Resume from Any Checkpoint',
    description: 'Runs automatically save a Walrus Checkpoint at three nodes: Research, Script, and Compliance. If a run is interrupted, open the Checkpoints tab on the run detail page to resume from any saved point — full context restored, no restart needed.',
    placement: 'center',
    action: 'View Checkpoints',
    actionHref: '/workflow',
    tag: 'Run Resume',
  },
  {
    id: 'provenance',
    target: '',
    title: 'Content Provenance — Full Lineage Graph',
    description: 'Every published content package shows a complete provenance graph: Memory v1 → Production Run (5 agent nodes) → Memory Patch → Memory v2 → Content Package. Each node has a corresponding Walrus Blob ID and Sui Object ID for independent verification.',
    placement: 'center',
    action: 'View Example Package',
    actionHref: '/',
    tag: 'Provenance',
  },
  {
    id: 'collaborators',
    target: '[data-tour="dashboard-channels"]',
    title: 'Access Control — Collaborator Permissions',
    description: 'In the Collaborators tab on any channel detail page, assign roles to any Sui address: Viewer (read-only), Editor (can create runs), Publisher (can publish packages), or Admin (full control). Permissions are written on-chain via channel::set_collaborator().',
    placement: 'right',
    tag: 'Access Control',
  },
  {
    id: 'assets-walrus',
    target: '[data-tour="assets-section"]',
    title: 'Verifiable Assets — Walrus Blobs',
    description: 'All content assets (scripts, storyboards, subtitles, thumbnails, videos, decision logs) are stored as blobs on the Walrus decentralized network. Every Blob ID can be independently verified in the Walrus browser — assets are permanently accessible with no dependency on any central server.',
    placement: 'top',
  },
  {
    id: 'finish',
    target: '',
    title: 'Tour Complete — Ready to Build',
    description: "You've explored all 6 core features: Memory Diff, Run Resume, Multi-Agent Memory Inspector, Model Portability, Content Provenance, and Access Control.\n\nRecommended demo path: Create a channel → New run (choose a model) → Inspect Memory Access → View Checkpoints → Publish a content package → Explore the provenance graph.\n\nTo replay this tour at any time, click the Guide button in the top-right header.",
    placement: 'center',
    action: 'Start Building',
    actionHref: '/channel/new',
  },
];

type TourContextType = {
  isActive: boolean;
  currentStep: number;
  steps: TourStep[];
  start: () => void;
  stop: () => void;
  next: () => void;
  prev: () => void;
  goTo: (index: number) => void;
};

const TourContext = createContext<TourContextType | null>(null);

const STORAGE_KEY = 'memtube_tour_seen';

export function TourProvider({ children }: { children: React.ReactNode }) {
  const [isActive, setIsActive] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    const seen = localStorage.getItem(STORAGE_KEY);
    if (!seen) {
      const timer = setTimeout(() => setIsActive(true), 800);
      return () => clearTimeout(timer);
    }
  }, []);

  const start = useCallback(() => {
    setCurrentStep(0);
    setIsActive(true);
  }, []);

  const stop = useCallback(() => {
    setIsActive(false);
    localStorage.setItem(STORAGE_KEY, '1');
  }, []);

  const next = useCallback(() => {
    setCurrentStep(prev => {
      if (prev >= TOUR_STEPS.length - 1) {
        setIsActive(false);
        localStorage.setItem(STORAGE_KEY, '1');
        return prev;
      }
      return prev + 1;
    });
  }, []);

  const prev = useCallback(() => {
    setCurrentStep(prev => Math.max(0, prev - 1));
  }, []);

  const goTo = useCallback((index: number) => {
    setCurrentStep(index);
  }, []);

  return (
    <TourContext.Provider value={{ isActive, currentStep, steps: TOUR_STEPS, start, stop, next, prev, goTo }}>
      {children}
    </TourContext.Provider>
  );
}

export function useTour() {
  const ctx = useContext(TourContext);
  if (!ctx) throw new Error('useTour must be used within TourProvider');
  return ctx;
}
