import type {
  Account,
  ActivityItem,
  AppNotification,
  ChannelSlice,
  Product,
  RangeDataset,
  RangeKey,
  SeriesPoint,
  TeamMember,
  Transaction,
} from "./types";

/**
 * Fictional demo data for a portfolio sample.
 * Company names, people, and metrics are invented for illustration only.
 */

function points(
  labels: string[],
  revenue: number[],
  activeUsers: number[],
  conversions: number[],
): SeriesPoint[] {
  return labels.map((label, i) => ({
    label,
    revenue: revenue[i],
    activeUsers: activeUsers[i],
    conversions: conversions[i],
  }));
}

export const RANGES: RangeDataset[] = [
  {
    key: "7d",
    label: "7D",
    caption: "Last 7 days",
    points: points(
      ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      [18400, 21200, 19800, 24100, 26900, 22400, 23800],
      [3120, 3480, 3310, 3890, 4210, 3640, 3980],
      [214, 246, 231, 288, 317, 259, 274],
    ),
    deltas: { revenue: 8.4, activeUsers: 6.1, conversions: 11.2, churn: -0.3 },
    churnRate: 1.8,
  },
  {
    key: "30d",
    label: "30D",
    caption: "Last 30 days",
    points: points(
      ["Week 1", "Week 2", "Week 3", "Week 4", "Week 5"],
      [118400, 126900, 121300, 139800, 148200],
      [18420, 19760, 19110, 21340, 22890],
      [1284, 1396, 1341, 1528, 1647],
    ),
    deltas: { revenue: 12.6, activeUsers: 9.8, conversions: 14.3, churn: -0.5 },
    churnRate: 1.6,
  },
  {
    key: "90d",
    label: "90D",
    caption: "Last 90 days",
    points: points(
      ["Month 1", "Month 2", "Month 3"],
      [342800, 389400, 441900],
      [52100, 58460, 64720],
      [3712, 4208, 4896],
    ),
    deltas: { revenue: 18.9, activeUsers: 15.4, conversions: 21.7, churn: -0.8 },
    churnRate: 1.4,
  },
  {
    key: "12m",
    label: "12M",
    caption: "Last 12 months",
    points: points(
      ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      [96400, 102800, 118600, 124200, 139700, 148900, 161300, 172600, 189400, 204800, 226100, 248500],
      [14200, 15180, 17340, 18020, 19860, 21040, 22610, 23980, 26120, 27940, 30180, 32640],
      [1024, 1108, 1286, 1352, 1518, 1624, 1761, 1879, 2064, 2248, 2481, 2736],
    ),
    deltas: { revenue: 42.8, activeUsers: 36.5, conversions: 48.1, churn: -1.2 },
    churnRate: 1.2,
  },
];

export const RANGE_MAP: Record<RangeKey, RangeDataset> = Object.fromEntries(
  RANGES.map((range) => [range.key, range]),
) as Record<RangeKey, RangeDataset>;

export const ACCOUNTS: Account[] = [
  { id: "acc-01", company: "Northwind Labs", owner: "Maya Chen", plan: "Enterprise", status: "Active", mrr: 12400, seats: 184, health: 96, lastActive: "2 min ago", region: "North America", usageTrend: [62, 68, 71, 76, 82, 88, 94], notes: "Strategic account; quarterly business review scheduled." },
  { id: "acc-02", company: "Helios Health", owner: "Jonas Weber", plan: "Scale", status: "Active", mrr: 6850, seats: 92, health: 91, lastActive: "18 min ago", region: "Europe", usageTrend: [54, 60, 63, 70, 74, 79, 86], notes: "Strong adoption across analytics and reporting modules." },
  { id: "acc-03", company: "Arcadia Retail", owner: "Sofia Marino", plan: "Scale", status: "At risk", mrr: 5920, seats: 76, health: 58, lastActive: "3 hours ago", region: "Europe", usageTrend: [78, 74, 69, 64, 60, 57, 53], notes: "Usage declining; customer success follow-up recommended." },
  { id: "acc-04", company: "Bluepeak Finance", owner: "Daniel Osei", plan: "Enterprise", status: "Active", mrr: 14900, seats: 231, health: 94, lastActive: "6 min ago", region: "North America", usageTrend: [58, 64, 70, 75, 81, 87, 92], notes: "Expansion opportunity in finance reporting seats." },
  { id: "acc-05", company: "Fernway Studio", owner: "Lena Fischer", plan: "Growth", status: "Trial", mrr: 0, seats: 14, health: 73, lastActive: "44 min ago", region: "Europe", usageTrend: [30, 38, 45, 52, 58, 64, 71], notes: "Trial onboarding in progress; activation checklist at 70%." },
  { id: "acc-06", company: "Kite & Co.", owner: "Arman Rahimi", plan: "Growth", status: "Active", mrr: 1480, seats: 28, health: 88, lastActive: "1 hour ago", region: "Middle East", usageTrend: [44, 50, 55, 61, 66, 72, 78], notes: "Healthy mid-market account with steady seat growth." },
  { id: "acc-07", company: "Orbit Logistics", owner: "Priya Nair", plan: "Scale", status: "Active", mrr: 7240, seats: 118, health: 90, lastActive: "12 min ago", region: "Asia Pacific", usageTrend: [52, 58, 62, 69, 75, 80, 85], notes: "High engagement from operations teams." },
  { id: "acc-08", company: "Meadow Education", owner: "Tom Alvarez", plan: "Starter", status: "Paused", mrr: 290, seats: 9, health: 41, lastActive: "6 days ago", region: "North America", usageTrend: [48, 44, 40, 37, 34, 31, 28], notes: "Paused after budget review; reactivation campaign planned." },
  { id: "acc-09", company: "Vantage Legal", owner: "Clara Dubois", plan: "Growth", status: "Active", mrr: 1960, seats: 34, health: 85, lastActive: "27 min ago", region: "Europe", usageTrend: [46, 52, 57, 63, 68, 74, 80], notes: "Consistent usage; candidate for case-study outreach." },
  { id: "acc-10", company: "Solstice Energy", owner: "Noah Berg", plan: "Enterprise", status: "Trial", mrr: 0, seats: 56, health: 79, lastActive: "9 min ago", region: "Europe", usageTrend: [35, 42, 48, 55, 61, 68, 74], notes: "Enterprise trial evaluating security and SSO requirements." },
  { id: "acc-11", company: "Harborline Travel", owner: "Aiko Tanaka", plan: "Scale", status: "At risk", mrr: 6110, seats: 83, health: 52, lastActive: "5 hours ago", region: "Asia Pacific", usageTrend: [72, 68, 63, 59, 55, 51, 47], notes: "At-risk account; executive sponsor review requested." },
  { id: "acc-12", company: "CedarWorks", owner: "Omar Haddad", plan: "Starter", status: "Active", mrr: 390, seats: 11, health: 82, lastActive: "2 hours ago", region: "Middle East", usageTrend: [40, 46, 51, 57, 62, 68, 73], notes: "Small team with reliable weekly usage." },
];

export const ACTIVITY: ActivityItem[] = [
  { id: "act-1", kind: "upgrade", title: "Northwind Labs upgraded to Enterprise", detail: "184 seats · annual billing", time: "12 min ago" },
  { id: "act-2", kind: "signup", title: "New workspace created", detail: "Fernway Studio started a Growth trial", time: "44 min ago" },
  { id: "act-3", kind: "alert", title: "Usage dropped at Harborline Travel", detail: "Weekly active seats down 23% (sample signal)", time: "1 hour ago" },
  { id: "act-4", kind: "payment", title: "Invoice paid", detail: "Bluepeak Finance · monthly subscription", time: "2 hours ago" },
  { id: "act-5", kind: "invite", title: "18 teammates invited", detail: "Orbit Logistics expanded its workspace", time: "3 hours ago" },
  { id: "act-6", kind: "report", title: "Weekly digest generated", detail: "Revenue, retention, and product usage summary", time: "5 hours ago" },
];

export const CHANNELS: ChannelSlice[] = [
  { name: "Organic search", share: 38, color: "#38bdf8" },
  { name: "Product-led", share: 27, color: "#a78bfa" },
  { name: "Referrals", share: 18, color: "#34d399" },
  { name: "Paid campaigns", share: 11, color: "#fbbf24" },
  { name: "Other", share: 6, color: "#94a3b8" },
];

export const PRODUCTS: Product[] = [
  { id: "prod-core", name: "Pulseboard Core", category: "Analytics", description: "Real-time dashboards, funnels, and retention cohorts for product teams.", adoption: 92, activeAccounts: 1184, revenueShare: 46, trend: 12.4, enabled: true },
  { id: "prod-revenue", name: "Revenue Lens", category: "Finance", description: "Subscription revenue, expansion, contraction, and churn intelligence.", adoption: 74, activeAccounts: 862, revenueShare: 24, trend: 18.1, enabled: true },
  { id: "prod-alerts", name: "Signal Alerts", category: "Automation", description: "Anomaly detection and threshold alerts delivered to Slack and email.", adoption: 63, activeAccounts: 701, revenueShare: 12, trend: 9.6, enabled: true },
  { id: "prod-warehouse", name: "Warehouse Sync", category: "Data", description: "Scheduled exports to Snowflake, BigQuery, and Postgres.", adoption: 48, activeAccounts: 438, revenueShare: 9, trend: 6.2, enabled: false },
  { id: "prod-ai", name: "Insight Copilot", category: "AI", description: "Natural-language questions over product and revenue data.", adoption: 37, activeAccounts: 356, revenueShare: 6, trend: 24.8, enabled: true },
  { id: "prod-embeds", name: "Embedded Reports", category: "Platform", description: "White-label dashboards customers can embed in their own product.", adoption: 29, activeAccounts: 244, revenueShare: 3, trend: 4.9, enabled: false },
];

export const TRANSACTIONS: Transaction[] = [
  { id: "txn-9041", company: "Bluepeak Finance", description: "Enterprise plan · monthly", amount: 14900, status: "Paid", date: "Dec 26, 2026", method: "Card ···· 4242" },
  { id: "txn-9038", company: "Northwind Labs", description: "Enterprise plan · annual uplift", amount: 12400, status: "Paid", date: "Dec 25, 2026", method: "ACH transfer" },
  { id: "txn-9033", company: "Orbit Logistics", description: "Scale plan · monthly", amount: 7240, status: "Paid", date: "Dec 24, 2026", method: "Card ···· 1881" },
  { id: "txn-9029", company: "Helios Health", description: "Scale plan · monthly", amount: 6850, status: "Pending", date: "Dec 24, 2026", method: "Invoice" },
  { id: "txn-9024", company: "Harborline Travel", description: "Scale plan · monthly", amount: 6110, status: "Failed", date: "Dec 23, 2026", method: "Card ···· 9074" },
  { id: "txn-9019", company: "Arcadia Retail", description: "Scale plan · monthly", amount: 5920, status: "Paid", date: "Dec 22, 2026", method: "Card ···· 5520" },
  { id: "txn-9014", company: "Vantage Legal", description: "Growth plan · monthly", amount: 1960, status: "Paid", date: "Dec 21, 2026", method: "Card ···· 3310" },
  { id: "txn-9009", company: "Kite & Co.", description: "Growth plan · monthly", amount: 1480, status: "Refunded", date: "Dec 20, 2026", method: "Card ···· 7745" },
  { id: "txn-9004", company: "CedarWorks", description: "Starter plan · monthly", amount: 390, status: "Paid", date: "Dec 19, 2026", method: "Card ···· 6102" },
];

export const TEAM: TeamMember[] = [
  { id: "team-1", name: "Alireza Torabi", email: "torabia613@gmail.com", role: "Owner", status: "Active", lastActive: "Now" },
  { id: "team-2", name: "Maya Chen", email: "maya@pulseboard.example", role: "Admin", status: "Active", lastActive: "24 min ago" },
  { id: "team-3", name: "Jonas Weber", email: "jonas@pulseboard.example", role: "Analyst", status: "Active", lastActive: "2 hours ago" },
  { id: "team-4", name: "Sofia Marino", email: "sofia@pulseboard.example", role: "Analyst", status: "Invited", lastActive: "Invite sent yesterday" },
  { id: "team-5", name: "Daniel Osei", email: "daniel@pulseboard.example", role: "Viewer", status: "Active", lastActive: "Yesterday" },
];

export const NOTIFICATIONS: AppNotification[] = [
  { id: "notif-1", title: "Revenue milestone reached", detail: "Sample workspace crossed its monthly revenue target.", time: "18 min ago", unread: true, tone: "success" },
  { id: "notif-2", title: "At-risk account needs attention", detail: "Harborline Travel usage is trending down.", time: "1 hour ago", unread: true, tone: "warning" },
  { id: "notif-3", title: "Weekly digest is ready", detail: "Your revenue and retention summary has been generated.", time: "3 hours ago", unread: true, tone: "info" },
  { id: "notif-4", title: "New teammate joined", detail: "Jonas Weber accepted the Analyst invitation.", time: "Yesterday", unread: false, tone: "info" },
];

export const SEGMENTS: Array<{ key: import("./types").SegmentKey; label: string; factor: number }> = [
  { key: "all", label: "All segments", factor: 1 },
  { key: "enterprise", label: "Enterprise", factor: 0.46 },
  { key: "scale", label: "Scale", factor: 0.31 },
  { key: "growth", label: "Growth", factor: 0.16 },
  { key: "starter", label: "Starter", factor: 0.07 },
];
