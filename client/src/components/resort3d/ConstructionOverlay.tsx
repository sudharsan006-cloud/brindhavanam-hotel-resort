import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight, RotateCcw, SkipForward } from 'lucide-react';
import {
  ARCHITECTURAL_MILESTONES,
  getActiveScene,
} from '../../animations/constructionTimeline';

interface ConstructionOverlayProps {
  progress: number;
  onJumpToProgress: (p: number) => void;
  onSkipExperience: () => void;
  onReplayExperience: () => void;
  reducedMotion: boolean;
}

export function ConstructionOverlay({
  progress,
  onJumpToProgress,
  onSkipExperience,
  onReplayExperience,
  reducedMotion,
}: ConstructionOverlayProps) {
  const pct = Math.round(progress * 100);
  const scene = getActiveScene(progress);
  const isCompleted = progress >= 0.86;
  const isFinalPortal = progress >= 0.96;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-5 sm:p-8 lg:p-12">
      {/* Top Status & Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-14 sm:pt-16">
        <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-gold/30 bg-charcoal-obsidian/70 px-4 py-1.5 backdrop-blur-md">
          <span className="h-2 w-2 rounded-full bg-gold" />
          <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-gold-light">
            BRINDHAVANAM — {pct}% COMPLETE
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {!isCompleted ? (
            <button
              type="button"
              onClick={onSkipExperience}
              className="inline-flex items-center gap-1.5 rounded-full border border-ivory/20 bg-charcoal-obsidian/75 px-4 py-1.5 text-xs font-medium text-ivory transition hover:border-gold hover:text-gold-light focus:outline-none focus:ring-2 focus:ring-gold"
            >
              <span>Skip Experience</span>
              <SkipForward className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onReplayExperience}
              className="inline-flex items-center gap-1.5 rounded-full border border-ivory/20 bg-charcoal-obsidian/75 px-4 py-1.5 text-xs font-medium text-ivory transition hover:border-gold hover:text-gold-light focus:outline-none focus:ring-2 focus:ring-gold"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Replay Experience</span>
            </button>
          )}
        </div>
      </div>

      {/* Center / Editorial Statement */}
      <div className="my-auto max-w-2xl">
        <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.28em] text-gold">
          {reducedMotion ? 'Architectural Sanctuary Showcase' : scene.title}
        </p>

        {progress < 0.10 && (
          <div className="mb-3">
            <span className="block font-serif text-3xl font-semibold tracking-[0.14em] text-ivory sm:text-5xl">
              BRINDHAVANAM
            </span>
            <span className="block font-mono text-xs uppercase tracking-[0.38em] text-gold-light">
              HOTEL &amp; RESORT
            </span>
          </div>
        )}

        <h1 className="font-serif text-3xl font-medium leading-[1.08] text-ivory drop-shadow-md sm:text-5xl lg:text-6xl">
          {scene.statement}
        </h1>

        {scene.subline && (
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-stone sm:text-base">
            {scene.subline}
          </p>
        )}

        {/* Scene 9 & 10 Final CTA */}
        {isCompleted && (
          <div className="pointer-events-auto mt-6 flex flex-wrap items-center gap-3">
            {!isFinalPortal && (
              <button
                type="button"
                onClick={onSkipExperience}
                className="inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3 text-sm font-semibold text-charcoal-obsidian transition hover:bg-gold-light"
              >
                <span>Explore Your Stay</span>
                <ArrowDown className="h-4 w-4" />
              </button>
            )}
            <Link
              to="/rooms"
              className="inline-flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-charcoal-obsidian transition hover:bg-gold-light"
            >
              <span>Explore Rooms</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/experiences"
              className="inline-flex items-center gap-2 rounded-full border border-ivory/35 bg-charcoal-obsidian/70 px-5 py-2.5 text-sm font-medium text-ivory backdrop-blur-md transition hover:border-gold hover:text-gold-light"
            >
              <span>Discover Experiences</span>
            </Link>
            <Link
              to="/rooms"
              className="inline-flex items-center gap-2 rounded-full border border-gold/60 bg-forest/85 px-5 py-2.5 text-sm font-medium text-gold-light backdrop-blur-md transition hover:bg-forest-soft"
            >
              <span>Book Your Stay</span>
            </Link>
          </div>
        )}
      </div>

      {/* Bottom Architectural Timeline Milestones + Scroll Prompt */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <nav
          aria-label="Architectural construction milestones"
          className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-2xl border border-ivory/15 bg-charcoal-obsidian/75 p-1.5 backdrop-blur-md"
        >
          {ARCHITECTURAL_MILESTONES.map((m) => {
            const active = scene.milestone === m.label;
            const passed = progress >= m.progress;
            return (
              <button
                key={m.label}
                type="button"
                onClick={() => onJumpToProgress(m.progress)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-gold ${
                  active
                    ? 'bg-gold text-charcoal-obsidian font-semibold'
                    : passed
                    ? 'text-gold-light hover:bg-ivory/10'
                    : 'text-stone/70 hover:bg-ivory/5 hover:text-ivory'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center justify-between gap-4">
          {progress < 0.08 && !reducedMotion && (
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-gold-light">
              <span className="inline-flex h-7 w-7 animate-bounce items-center justify-center rounded-full border border-gold/40">
                <ArrowDown className="h-3.5 w-3.5" />
              </span>
              <span>Scroll to Construct</span>
            </div>
          )}
          <span className="hidden font-mono text-[10px] tracking-wider text-stone/70 md:inline">
            CONCEPTUAL ARCHITECTURAL VISUALIZATION
          </span>
        </div>
      </div>
    </div>
  );
}
