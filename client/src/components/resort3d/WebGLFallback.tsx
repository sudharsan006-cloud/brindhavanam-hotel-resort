interface WebGLFallbackProps {
  progressPercent: number;
}

export function WebGLFallback({ progressPercent }: WebGLFallbackProps) {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-charcoal-obsidian">
      <img
        src="/images/resort-hero.jpg"
        alt="Brindhavanam Hotel & Resort architectural visualization"
        className="h-full w-full object-cover transition-all duration-700"
        style={{
          opacity: 0.35 + (progressPercent / 100) * 0.55,
          filter: progressPercent < 30 ? 'grayscale(0.7) contrast(1.1)' : 'none',
        }}
      />
      <div className="architectural-grid-bg absolute inset-0 opacity-60" />
      <div className="absolute inset-0 bg-gradient-to-t from-charcoal-obsidian via-charcoal-obsidian/45 to-charcoal-obsidian/70" />
    </div>
  );
}
