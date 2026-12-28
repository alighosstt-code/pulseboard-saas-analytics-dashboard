import type { Account, SegmentKey, SeriesPoint } from "./types";

export const SEGMENT_FACTORS: Record<SegmentKey, number> = {
  all: 1,
  enterprise: 0.46,
  scale: 0.31,
  growth: 0.16,
  starter: 0.07,
};

const SEGMENT_PLAN: Partial<Record<SegmentKey, Account["plan"]>> = {
  enterprise: "Enterprise",
  scale: "Scale",
  growth: "Growth",
  starter: "Starter",
};

/** Scale a fictional series to the selected customer segment. */
export function applySegment(points: SeriesPoint[], segment: SegmentKey): SeriesPoint[] {
  const factor = SEGMENT_FACTORS[segment];
  if (factor === 1) return points;
  return points.map((point) => ({
    ...point,
    revenue: Math.round(point.revenue * factor),
    activeUsers: Math.round(point.activeUsers * factor),
    conversions: Math.round(point.conversions * factor),
  }));
}

export interface Summary {
  revenue: number;
  activeUsers: number;
  conversions: number;
  conversionRate: number;
  averageRevenuePerUser: number;
}

export function summarize(points: SeriesPoint[]): Summary {
  const revenue = points.reduce((sum, p) => sum + p.revenue, 0);
  const activeUsers = points.reduce((sum, p) => sum + p.activeUsers, 0);
  const conversions = points.reduce((sum, p) => sum + p.conversions, 0);
  return {
    revenue,
    activeUsers,
    conversions,
    conversionRate: activeUsers === 0 ? 0 : (conversions / activeUsers) * 100,
    averageRevenuePerUser: activeUsers === 0 ? 0 : revenue / activeUsers,
  };
}

export function accountsForSegment(accounts: Account[], segment: SegmentKey): Account[] {
  const plan = SEGMENT_PLAN[segment];
  return plan ? accounts.filter((account) => account.plan === plan) : accounts;
}

export interface AccountFilters {
  query?: string;
  plan?: string;
  status?: string;
}

export function filterAccounts(accounts: Account[], filters: AccountFilters): Account[] {
  const query = (filters.query ?? "").trim().toLowerCase();
  return accounts.filter((account) => {
    if (filters.plan && filters.plan !== "All plans" && account.plan !== filters.plan) return false;
    if (filters.status && filters.status !== "All statuses" && account.status !== filters.status) return false;
    if (!query) return true;
    return [account.company, account.owner, account.region, account.plan, account.status]
      .join(" ")
      .toLowerCase()
      .includes(query);
  });
}

export type AccountSortKey = "company" | "mrr" | "seats" | "health";

export function sortAccounts(
  accounts: Account[],
  key: AccountSortKey,
  direction: "asc" | "desc",
): Account[] {
  const sign = direction === "asc" ? 1 : -1;
  return [...accounts].sort((a, b) => {
    if (key === "company") return a.company.localeCompare(b.company) * sign;
    return (a[key] - b[key]) * sign;
  });
}

export interface Page<T> {
  items: T[];
  page: number;
  pageCount: number;
  total: number;
}

export function paginate<T>(items: T[], page: number, pageSize: number): Page<T> {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(Math.max(1, page), pageCount);
  const start = (safePage - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    page: safePage,
    pageCount,
    total: items.length,
  };
}

export function toCsv(rows: Array<Record<string, string | number>>): string {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  const escape = (value: string | number) => {
    const text = String(value);
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return [headers.join(","), ...rows.map((row) => headers.map((h) => escape(row[h])).join(","))].join("\n");
}
