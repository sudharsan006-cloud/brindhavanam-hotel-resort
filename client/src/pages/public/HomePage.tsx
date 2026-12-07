import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { apiFetch } from '../../api/client';
import { PublicNavbar } from '../../components/navigation/PublicNavbar';
import { PublicFooter } from '../../components/navigation/PublicFooter';
import { ResortCanvas } from '../../components/resort3d/ResortCanvas';
import { ConstructionOverlay } from '../../components/resort3d/ConstructionOverlay';
import {
  HomeShowcase,
  type PublicOverviewData,
} from '../../components/sections/HomeShowcase';

gsap.registerPlugin(ScrollTrigger);

const SEEN_INTRO_KEY = 'brindhavanam_intro_completed';

export function HomePage() {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<number>(0);
  const [displayProgress, setDisplayProgress] = useState(0);
  const [overview, setOverview] = useState<PublicOverviewData | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    apiFetch<PublicOverviewData>('/public/overview')
      .then(setOverview)
      .catch((err) => console.error('Overview load error:', err));
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const prefersReduced = mq.matches;
    setReducedMotion(prefersReduced);

    if (prefersReduced) {
      progressRef.current = 0.92;
      setDisplayProgress(0.92);
      return;
    }

    // If visitor already completed intro in this browser session and navigates back,
    // allow instant access without trapping them, while still allowing Replay
    const alreadySeen = sessionStorage.getItem(SEEN_INTRO_KEY) === '1';
    if (alreadySeen && window.scrollY === 0) {
      progressRef.current = 0;
      setDisplayProgress(0);
    }

    let lastPct = -1;
    const trigger = ScrollTrigger.create({
      trigger: scrollContainerRef.current,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.25,
      onUpdate: (self) => {
        const p = Math.max(0, Math.min(1, self.progress));
        progressRef.current = p;
        const pct = Math.round(p * 100);
        if (pct !== lastPct) {
          lastPct = pct;
          setDisplayProgress(p);
        }
        if (p >= 0.96) {
          sessionStorage.setItem(SEEN_INTRO_KEY, '1');
        }
      },
    });

    return () => {
      trigger.kill();
    };
  }, []);

  const jumpToProgress = (targetProgress: number) => {
    if (!scrollContainerRef.current) return;
    const rect = scrollContainerRef.current.getBoundingClientRect();
    const docTop = window.scrollY + rect.top;
    const scrollableHeight = Math.max(
      1,
      scrollContainerRef.current.offsetHeight - window.innerHeight
    );
    const targetY = docTop + scrollableHeight * targetProgress;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  };

  const handleSkipExperience = () => {
    sessionStorage.setItem(SEEN_INTRO_KEY, '1');
    const showcase = document.getElementById('explore-stay');
    if (showcase) {
      showcase.scrollIntoView({ behavior: 'smooth' });
    } else {
      jumpToProgress(1);
    }
  };

  const handleReplayExperience = () => {
    sessionStorage.removeItem(SEEN_INTRO_KEY);
    progressRef.current = 0;
    setDisplayProgress(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-charcoal-obsidian text-ivory">
      <PublicNavbar transparent />

      {/* Scroll-Driven 3D Construction Timeline Container */}
      <section
        ref={scrollContainerRef}
        aria-label="From Blueprint to Paradise 3D Resort Construction"
        className={`relative ${reducedMotion ? 'h-screen' : 'h-[780vh]'}`}
      >
        <div className="sticky top-0 h-screen w-full overflow-hidden">
          <ResortCanvas
            progressRef={progressRef}
            progressPercent={Math.round(displayProgress * 100)}
          />
          <ConstructionOverlay
            progress={displayProgress}
            onJumpToProgress={jumpToProgress}
            onSkipExperience={handleSkipExperience}
            onReplayExperience={handleReplayExperience}
            reducedMotion={reducedMotion}
          />
        </div>
      </section>

      {/* Scene 10 Transition into Complete Hospitality Platform */}
      <HomeShowcase data={overview} />
      <PublicFooter />
    </div>
  );
}
