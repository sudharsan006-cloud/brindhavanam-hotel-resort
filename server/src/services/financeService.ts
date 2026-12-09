import { pool } from '../db/pool.js';

export interface FinancialSummary {
  periodStart: string;
  periodEnd: string;
  grossRevenue: number;
  revenueByPillar: Array<{
    pillar: string;
    label: string;
    total: number;
    sharePercent: number;
  }>;
  operatingCosts: number;
  operatingCostsByCategory: Array<{
    category: string;
    total: number;
  }>;
  ebitda: number;
  depreciationCosts: number;
  financingCosts: number;
  netProfit: number;
  netProfitMargin: number;
  monthlyTrend: Array<{
    month: string;
    revenue: number;
    operatingCosts: number;
    ebitda: number;
    netProfit: number;
  }>;
}

const PILLAR_LABELS: Record<string, string> = {
  room_accommodation: 'Room Accommodation',
  food_beverage: 'Food & Beverage',
  events_banquets: 'Events & Banquets',
  leisure_experiences: 'Leisure & Experiences',
  packages_partnerships: 'Packages & Partnerships',
  ancillary: 'Ancillary Revenue',
  membership: 'Paid Guest Memberships',
};

export async function getFinancialSummary(
  startDate: string,
  endDate: string,
  propertyId?: number
): Promise<FinancialSummary> {
  const revRows = await pool.query(
    `SELECT pillar, COALESCE(SUM(amount), 0) AS total
     FROM revenue_records
     WHERE recorded_date BETWEEN $1::date AND $2::date
       AND ($3::int IS NULL OR property_id = $3)
     GROUP BY pillar`,
    [startDate, endDate, propertyId ?? null]
  );

  const revMap = new Map<string, number>();
  for (const r of revRows.rows) {
    revMap.set(r.pillar, Number(r.total));
  }

  const grossRevenue = Array.from(revMap.values()).reduce((a, b) => a + b, 0);

  const revenueByPillar = Object.keys(PILLAR_LABELS).map((pillar) => {
    const total = Number((revMap.get(pillar) ?? 0).toFixed(2));
    return {
      pillar,
      label: PILLAR_LABELS[pillar],
      total,
      sharePercent:
        grossRevenue > 0 ? Number(((total / grossRevenue) * 100).toFixed(2)) : 0,
    };
  });

  const expRows = await pool.query(
    `SELECT cost_group, category, COALESCE(SUM(amount), 0) AS total
     FROM expenses
     WHERE recorded_date BETWEEN $1::date AND $2::date
       AND ($3::int IS NULL OR property_id = $3)
     GROUP BY cost_group, category`,
    [startDate, endDate, propertyId ?? null]
  );

  let operatingCosts = 0;
  let depreciationCosts = 0;
  let financingCosts = 0;
  const opCatMap = new Map<string, number>();

  for (const row of expRows.rows) {
    const amt = Number(row.total);
    if (row.cost_group === 'operating') {
      operatingCosts += amt;
      opCatMap.set(row.category, (opCatMap.get(row.category) ?? 0) + amt);
    } else if (row.cost_group === 'depreciation') {
      depreciationCosts += amt;
    } else if (row.cost_group === 'financing') {
      financingCosts += amt;
    }
  }

  const opCategories = ['Operations', 'Payroll', 'Marketing', 'Administration'];
  const operatingCostsByCategory = opCategories.map((cat) => ({
    category: cat,
    total: Number((opCatMap.get(cat) ?? 0).toFixed(2)),
  }));

  // Core Financial Equation:
  // Revenue (Gross Sales) - Operating Costs = EBITDA
  // EBITDA - Depreciation & Financing Costs = Net Profit
  const ebitda = Number((grossRevenue - operatingCosts).toFixed(2));
  const netProfit = Number(
    (ebitda - depreciationCosts - financingCosts).toFixed(2)
  );
  const netProfitMargin =
    grossRevenue > 0
      ? Number(((netProfit / grossRevenue) * 100).toFixed(2))
      : 0;

  const trendRows = await pool.query(
    `WITH rev AS (
       SELECT to_char(date_trunc('month', recorded_date), 'YYYY-MM') AS m,
              SUM(amount) AS revenue
       FROM revenue_records
       WHERE recorded_date BETWEEN $1::date AND $2::date
         AND ($3::int IS NULL OR property_id = $3)
       GROUP BY 1
     ),
     exp AS (
       SELECT to_char(date_trunc('month', recorded_date), 'YYYY-MM') AS m,
              SUM(CASE WHEN cost_group = 'operating' THEN amount ELSE 0 END) AS op_costs,
              SUM(CASE WHEN cost_group IN ('depreciation', 'financing') THEN amount ELSE 0 END) AS non_op_costs
       FROM expenses
       WHERE recorded_date BETWEEN $1::date AND $2::date
         AND ($3::int IS NULL OR property_id = $3)
       GROUP BY 1
     )
     SELECT COALESCE(rev.m, exp.m) AS month,
            COALESCE(rev.revenue, 0) AS revenue,
            COALESCE(exp.op_costs, 0) AS op_costs,
            COALESCE(exp.non_op_costs, 0) AS non_op_costs
     FROM rev
     FULL OUTER JOIN exp ON rev.m = exp.m
     ORDER BY 1 ASC`,
    [startDate, endDate, propertyId ?? null]
  );

  const monthlyTrend = trendRows.rows.map((r) => {
    const rev = Number(r.revenue);
    const op = Number(r.op_costs);
    const nonOp = Number(r.non_op_costs);
    const mEbitda = Number((rev - op).toFixed(2));
    return {
      month: r.month,
      revenue: Number(rev.toFixed(2)),
      operatingCosts: Number(op.toFixed(2)),
      ebitda: mEbitda,
      netProfit: Number((mEbitda - nonOp).toFixed(2)),
    };
  });

  return {
    periodStart: startDate,
    periodEnd: endDate,
    grossRevenue: Number(grossRevenue.toFixed(2)),
    revenueByPillar,
    operatingCosts: Number(operatingCosts.toFixed(2)),
    operatingCostsByCategory,
    ebitda,
    depreciationCosts: Number(depreciationCosts.toFixed(2)),
    financingCosts: Number(financingCosts.toFixed(2)),
    netProfit,
    netProfitMargin,
    monthlyTrend,
  };
}
