'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { X, ArrowLeft, ArrowRight, Zap, BookOpen } from 'lucide-react';
import { useTour, TOUR_STEPS } from './TourContext';

type Rect = { top: number; left: number; width: number; height: number };

const PADDING = 10;

function useTargetRect(selector: string, isActive: boolean): Rect | null {
  const [rect, setRect] = useState<Rect | null>(null);

  useEffect(() => {
    if (!isActive || !selector) {
      setRect(null);
      return;
    }

    const measure = () => {
      const el = document.querySelector(selector);
      if (!el) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
    };

    measure();
    const timer = setInterval(measure, 200);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      clearInterval(timer);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [selector, isActive]);

  return rect;
}

function getPopoverPosition(
  rect: Rect | null,
  placement: string,
  popoverW: number,
  popoverH: number,
) {
  if (!rect || placement === 'center') {
    return {
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
    };
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const gap = 16;

  if (placement === 'right') {
    let left = rect.left + rect.width + gap;
    let top = rect.top + rect.height / 2 - popoverH / 2;
    if (left + popoverW > vw - 8) left = rect.left - popoverW - gap;
    top = Math.max(8, Math.min(top, vh - popoverH - 8));
    return { top: `${top}px`, left: `${left}px`, transform: 'none' };
  }
  if (placement === 'left') {
    let left = rect.left - popoverW - gap;
    let top = rect.top + rect.height / 2 - popoverH / 2;
    if (left < 8) left = rect.left + rect.width + gap;
    top = Math.max(8, Math.min(top, vh - popoverH - 8));
    return { top: `${top}px`, left: `${left}px`, transform: 'none' };
  }
  if (placement === 'bottom') {
    let top = rect.top + rect.height + gap;
    let left = rect.left + rect.width / 2 - popoverW / 2;
    if (top + popoverH > vh - 8) top = rect.top - popoverH - gap;
    left = Math.max(8, Math.min(left, vw - popoverW - 8));
    return { top: `${top}px`, left: `${left}px`, transform: 'none' };
  }
  // top
  let top = rect.top - popoverH - gap;
  let left = rect.left + rect.width / 2 - popoverW / 2;
  if (top < 8) top = rect.top + rect.height + gap;
  left = Math.max(8, Math.min(left, vw - popoverW - 8));
  return { top: `${top}px`, left: `${left}px`, transform: 'none' };
}

function SpotlightMask({ rect }: { rect: Rect | null }) {
  if (!rect) return null;

  const x = rect.left - PADDING;
  const y = rect.top - PADDING;
  const w = rect.width + PADDING * 2;
  const h = rect.height + PADDING * 2;
  const r = 10;

  return (
    <svg
      className="fixed inset-0 w-full h-full pointer-events-none"
      style={{ zIndex: 9998 }}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <mask id="spotlight-mask">
          <rect width="100%" height="100%" fill="white" />
          <rect x={x} y={y} width={w} height={h} rx={r} ry={r} fill="black" />
        </mask>
      </defs>
      <rect
        width="100%"
        height="100%"
        fill="rgba(0,0,0,0.72)"
        mask="url(#spotlight-mask)"
      />
      {/* Highlight border around target */}
      <rect
        x={x - 1}
        y={y - 1}
        width={w + 2}
        height={h + 2}
        rx={r + 1}
        ry={r + 1}
        fill="none"
        stroke="rgba(142,213,255,0.6)"
        strokeWidth="1.5"
      />
      {/* Animated glow */}
      <rect
        x={x - 3}
        y={y - 3}
        width={w + 6}
        height={h + 6}
        rx={r + 3}
        ry={r + 3}
        fill="none"
        stroke="rgba(142,213,255,0.2)"
        strokeWidth="2"
        className="animate-pulse"
      />
    </svg>
  );
}

export default function TourOverlay() {
  const { isActive, currentStep, steps, next, prev, stop } = useTour();
  const router = useRouter();
  const popoverRef = useRef<HTMLDivElement>(null);
  const [popoverSize, setPopoverSize] = useState({ w: 340, h: 200 });
  const [visible, setVisible] = useState(false);

  const step = steps[currentStep];
  const isCenter = !step?.target || step?.placement === 'center';
  const rect = useTargetRect(step?.target ?? '', isActive && !isCenter);

  useEffect(() => {
    if (!isActive) { setVisible(false); return; }
    setVisible(false);
    const t = setTimeout(() => setVisible(true), 120);
    return () => clearTimeout(t);
  }, [isActive, currentStep]);

  useEffect(() => {
    if (popoverRef.current) {
      const r = popoverRef.current.getBoundingClientRect();
      setPopoverSize({ w: r.width || 340, h: r.height || 200 });
    }
  }, [currentStep, visible]);

  const handleAction = useCallback(() => {
    if (step?.actionHref) router.push(step.actionHref);
    next();
  }, [step, next, router]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (!isActive) return;
    if (e.key === 'ArrowRight' || e.key === 'Enter') next();
    if (e.key === 'ArrowLeft') prev();
    if (e.key === 'Escape') stop();
  }, [isActive, next, prev, stop]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  if (!isActive || !step) return null;

  const pos = getPopoverPosition(
    isCenter ? null : rect,
    step.placement ?? 'bottom',
    popoverSize.w,
    popoverSize.h,
  );

  const progress = ((currentStep + 1) / steps.length) * 100;

  return (
    <>
      {/* Dark backdrop for center steps */}
      {isCenter && (
        <div
          className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          style={{ zIndex: 9997 }}
          onClick={stop}
        />
      )}

      {/* Spotlight mask for targeted steps */}
      {!isCenter && <SpotlightMask rect={rect} />}

      {/* Click-blocker overlay (non-center) */}
      {!isCenter && (
        <div
          className="fixed inset-0"
          style={{ zIndex: 9998 }}
          onClick={stop}
        />
      )}

      {/* Popover card */}
      <div
        ref={popoverRef}
        className="fixed"
        style={{
          ...pos,
          zIndex: 9999,
          width: 340,
          opacity: visible ? 1 : 0,
          transform: visible
            ? (pos.transform ?? 'none')
            : `${pos.transform ?? 'none'} scale(0.94)`,
          transition: 'opacity 0.22s ease, transform 0.22s ease',
          pointerEvents: 'all',
        }}
        onClick={e => e.stopPropagation()}
      >
        <div
          className="rounded-2xl overflow-hidden shadow-2xl"
          style={{
            background: 'rgba(16, 19, 26, 0.97)',
            border: '1px solid rgba(142, 213, 255, 0.25)',
            boxShadow: '0 0 0 1px rgba(142,213,255,0.08) inset, 0 24px 64px rgba(0,0,0,0.7), 0 0 40px rgba(142,213,255,0.08)',
          }}
        >
          {/* Progress bar */}
          <div className="h-0.5 bg-white/5">
            <div
              className="h-full bg-gradient-to-r from-[#8ed5ff] to-[#bdc2ff] transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* Header */}
          <div className="flex items-center justify-between px-5 pt-4 pb-2">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-[#8ed5ff]/15 border border-[#8ed5ff]/25 flex items-center justify-center">
                <BookOpen className="w-3.5 h-3.5 text-[#8ed5ff]" />
              </div>
              <span className="text-[10px] font-mono text-[#8ed5ff] uppercase tracking-widest">
                {currentStep + 1} / {steps.length}
              </span>
            </div>
            <button
              onClick={stop}
              className="w-7 h-7 rounded-full flex items-center justify-center text-[#87929a] hover:text-[#e1e2eb] hover:bg-white/10 transition-all"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Content */}
          <div className="px-5 pb-2">
            {step.tag && (
              <span className="inline-block mb-2 text-[9px] font-mono uppercase tracking-widest px-2 py-0.5 rounded border border-[#8ed5ff]/30 text-[#8ed5ff] bg-[#8ed5ff]/8">
                {step.tag}
              </span>
            )}
            <h3 className="text-base font-bold text-[#e1e2eb] mb-2 leading-snug">{step.title}</h3>
            <p className="text-sm text-[#bdc8d1] leading-relaxed whitespace-pre-line">{step.description}</p>
          </div>

          {/* Step dots */}
          <div className="flex items-center justify-center gap-1.5 px-5 py-3">
            {steps.map((_, i) => (
              <div
                key={i}
                className="rounded-full transition-all duration-300"
                style={{
                  width: i === currentStep ? 20 : 6,
                  height: 6,
                  background: i === currentStep
                    ? '#8ed5ff'
                    : i < currentStep
                    ? 'rgba(142,213,255,0.4)'
                    : 'rgba(255,255,255,0.12)',
                }}
              />
            ))}
          </div>

          {/* Footer actions */}
          <div className="flex items-center gap-2 px-5 pb-5">
            {currentStep > 0 && (
              <button
                onClick={prev}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-mono text-[#bdc8d1] hover:text-[#e1e2eb] hover:bg-white/8 transition-all border border-white/8"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
            )}
            <div className="flex-1" />
            {step.action && step.actionHref ? (
              <button
                onClick={handleAction}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-mono text-[#00354a] bg-[#8ed5ff] hover:brightness-110 transition-all font-semibold"
              >
                <Zap className="w-3.5 h-3.5" /> {step.action}
              </button>
            ) : null}
            {currentStep < steps.length - 1 && (
              <button
                onClick={next}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-mono text-[#00354a] bg-[#8ed5ff] hover:brightness-110 active:scale-95 transition-all font-semibold"
              >
                {currentStep === 0 ? 'Get Started' : 'Next'} <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
            {currentStep === steps.length - 1 && (
              <button
                onClick={step.actionHref ? handleAction : stop}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-mono text-[#00354a] bg-[#8ed5ff] hover:brightness-110 active:scale-95 transition-all font-semibold"
              >
                <Zap className="w-3.5 h-3.5" />
                {step.action ?? 'Done'}
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
