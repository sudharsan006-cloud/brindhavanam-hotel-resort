export function HorizontalBarList({
  items,
  currencyPrefix = '₹',
}: {
  items: Array<{ label: string; value: number; subtitle?: string }>;
  currencyPrefix?: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="space-y-3">
      {items.map((item) => {
        const pct = Math.max(2, Math.round((item.value / max) * 100));
        return (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-ivory">{item.label}</span>
              <span className="font-mono text-gold-light">
                {currencyPrefix}
                {item.value.toLocaleString('en-IN')}
                {item.subtitle ? ` (${item.subtitle})` : ''}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-charcoal-obsidian/80">
              <div
                className="h-full rounded-full bg-gradient-to-r from-forest-soft via-gold-deep to-gold"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function MonthlyComparisonChart({
  data,
}: {
  data: Array<{
    month: string;
    revenue: number;
    operatingCosts: number;
    ebitda: number;
    netProfit: number;
  }>;
}) {
  if (!data.length) {
    return <p className="text-xs text-stone/70">No period data available.</p>;
  }
  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => [d.revenue, d.operatingCosts, Math.abs(d.netProfit)])
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4 text-[11px] text-stone">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-gold" /> Gross Revenue
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-rose-400/80" /> Operating Costs
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" /> Net Profit
        </span>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {data.map((m) => (
          <div
            key={m.month}
            className="rounded-xl border border-ivory/10 bg-charcoal-obsidian/60 p-3"
          >
            <p className="mb-2 font-mono text-xs text-gold-light">{m.month}</p>
            <div className="flex h-28 items-end gap-2 border-b border-ivory/10 pb-2">
              <div
                className="flex-1 rounded-t bg-gold/90"
                style={{ height: `${Math.max(8, (m.revenue / maxVal) * 100)}%` }}
                title={`Revenue: ₹${m.revenue.toLocaleString('en-IN')}`}
              />
              <div
                className="flex-1 rounded-t bg-rose-400/75"
                style={{
                  height: `${Math.max(8, (m.operatingCosts / maxVal) * 100)}%`,
                }}
                title={`Operating Costs: ₹${m.operatingCosts.toLocaleString('en-IN')}`}
              />
              <div
                className="flex-1 rounded-t bg-emerald-400/85"
                style={{
                  height: `${Math.max(
                    6,
                    (Math.max(0, m.netProfit) / maxVal) * 100
                  )}%`,
                }}
                title={`Net Profit: ₹${m.netProfit.toLocaleString('en-IN')}`}
              />
            </div>
            <div className="mt-2 space-y-0.5 text-[11px] text-stone">
              <div className="flex justify-between">
                <span>EBITDA</span>
                <span className="font-mono text-ivory">
                  ₹{m.ebitda.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Net Profit</span>
                <span className="font-mono text-emerald-300">
                  ₹{m.netProfit.toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
