export interface ConstructionSceneSpec {
  id: number;
  key: string;
  start: number;
  end: number;
  milestone: 'Vision' | 'Foundation' | 'Structure' | 'Facade' | 'Landscape' | 'Experience';
  title: string;
  statement: string;
  subline?: string;
}

export const CONSTRUCTION_SCENES: ConstructionSceneSpec[] = [
  {
    id: 1,
    key: 'empty-land',
    start: 0.0,
    end: 0.08,
    milestone: 'Vision',
    title: 'Scene 01 — The Empty Land',
    statement: 'Every extraordinary experience begins with a vision.',
    subline: 'Scroll to construct Brindhavanam Hotel & Resort from the ground up.',
  },
  {
    id: 2,
    key: 'blueprint',
    start: 0.08,
    end: 0.16,
    milestone: 'Vision',
    title: 'Scene 02 — Architectural Blueprint',
    statement: 'Designed around the art of hospitality.',
    subline: 'Structural grids, courtyard axes, and spatial proportions align.',
  },
  {
    id: 3,
    key: 'foundation',
    start: 0.16,
    end: 0.26,
    milestone: 'Foundation',
    title: 'Scene 03 — Foundation Construction',
    statement: 'Built on comfort. Designed for unforgettable stays.',
    subline: 'Travertine plinths, subterranean pool basin, and stepped podium terraces rise.',
  },
  {
    id: 4,
    key: 'structural-frame',
    start: 0.26,
    end: 0.38,
    milestone: 'Structure',
    title: 'Scene 04 — Structural Frame',
    statement: 'Precision engineering shapes calm sanctuaries.',
    subline: 'Columns, cross-beams, and multi-level floor slabs assemble progressively.',
  },
  {
    id: 5,
    key: 'building-shape',
    start: 0.38,
    end: 0.5,
    milestone: 'Structure',
    title: 'Scene 05 — The Building Takes Shape',
    statement: 'Where architecture meets warm hospitality.',
    subline: 'Suite wings, cantilevered balconies, and the grand porte-cochère emerge.',
  },
  {
    id: 6,
    key: 'facade',
    start: 0.5,
    end: 0.62,
    milestone: 'Facade',
    title: 'Scene 06 — Glass, Facade & Interiors',
    statement: 'Crafted in natural stone, warm timber, and daylight glass.',
    subline: 'Floor-to-ceiling glazing, teak louvers, and brushed brass railings complete.',
  },
  {
    id: 7,
    key: 'landscaping',
    start: 0.62,
    end: 0.74,
    milestone: 'Landscape',
    title: 'Scene 07 — The Resort Experience',
    statement: 'More than a stay. An experience.',
    subline: 'Infinity pool water fills, garden canopies bloom, and lounge terraces open.',
  },
  {
    id: 8,
    key: 'lighting',
    start: 0.74,
    end: 0.86,
    milestone: 'Experience',
    title: 'Scene 08 — Light, Life & Atmosphere',
    statement: 'Discover comfort. Create memories.',
    subline: 'Golden hour descends as suite lanterns and pool reflections come alive.',
  },
  {
    id: 9,
    key: 'completed',
    start: 0.86,
    end: 0.96,
    milestone: 'Experience',
    title: 'Scene 09 — The Completed Resort',
    statement: 'Welcome to Brindhavanam.',
    subline: 'Delivering Memorable Stays, Creating Lifetime Relationships.',
  },
  {
    id: 10,
    key: 'enter',
    start: 0.96,
    end: 1.0,
    milestone: 'Experience',
    title: 'Scene 10 — Enter the Experience',
    statement: 'Your Experience Begins Here.',
    subline: 'Conceptual architectural visualization — step inside the complete hospitality platform.',
  },
];

export const ARCHITECTURAL_MILESTONES: Array<{
  label: ConstructionSceneSpec['milestone'];
  progress: number;
}> = [
  { label: 'Vision', progress: 0.04 },
  { label: 'Foundation', progress: 0.21 },
  { label: 'Structure', progress: 0.36 },
  { label: 'Facade', progress: 0.56 },
  { label: 'Landscape', progress: 0.68 },
  { label: 'Experience', progress: 0.9 },
];

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

export function segmentEase(progress: number, start: number, end: number): number {
  if (progress <= start) return 0;
  if (progress >= end) return 1;
  return easeOutCubic((progress - start) / (end - start));
}

export function staggeredProgress(
  progress: number,
  start: number,
  end: number,
  index: number,
  total: number,
  spread = 0.5
): number {
  const duration = end - start;
  const itemDelay = total > 1 ? (index / (total - 1)) * duration * spread : 0;
  const itemDuration = duration * (1 - spread);
  return segmentEase(progress, start + itemDelay, start + itemDelay + itemDuration);
}

export function getActiveScene(progress: number): ConstructionSceneSpec {
  const p = clamp01(progress);
  for (let i = CONSTRUCTION_SCENES.length - 1; i >= 0; i--) {
    if (p >= CONSTRUCTION_SCENES[i].start) {
      return CONSTRUCTION_SCENES[i];
    }
  }
  return CONSTRUCTION_SCENES[0];
}
