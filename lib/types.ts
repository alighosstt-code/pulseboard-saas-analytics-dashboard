export type RangeKey = "7d" | "30d" | "90d" | "12m";
export type SegmentKey = "all" | "enterprise" | "scale" | "growth" | "starter";
export type ViewKey = "overview" | "revenue" | "customers" | "products" | "reports" | "team";

export interface SeriesPoint {
  label: string;
  revenue: number;
  activeUsers: number;
  conversions: number;
}

export interface RangeDataset {
  key: RangeKey;
  label: string;
  caption: string;
  points: SeriesPoint[];
  deltas: {
    revenue: number;
    activeUsers: number;
    conversions: number;
    churn: number;
  };
  churnRate: number;
}

export type Plan = "Starter" | "Growth" | "Scale" | "Enterprise";
export type AccountStatus = "Active" | "Trial" | "At risk" | "Paused";

export interface Account {
  id: string;
  company: string;
  owner: string;
  plan: Plan;
  status: AccountStatus;
  mrr: number;
  seats: number;
  health: number;
  lastActive: string;
  region: string;
  usageTrend: number[];
  notes: string;
}

export interface ActivityItem {
  id: string;
  kind: "signup" | "upgrade" | "payment" | "alert" | "invite" | "report";
  title: string;
  detail: string;
  time: string;
}

export interface ChannelSlice {
  name: string;
  share: number;
  color: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  description: string;
  adoption: number;
  activeAccounts: number;
  revenueShare: number;
  trend: number;
  enabled: boolean;
}

export interface Transaction {
  id: string;
  company: string;
  description: string;
  amount: number;
  status: "Paid" | "Pending" | "Failed" | "Refunded";
  date: string;
  method: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: "Owner" | "Admin" | "Analyst" | "Viewer";
  status: "Active" | "Invited";
  lastActive: string;
}

export interface AppNotification {
  id: string;
  title: string;
  detail: string;
  time: string;
  unread: boolean;
  tone: "info" | "success" | "warning";
}

export interface SavedView {
  id: string;
  name: string;
  view: ViewKey;
  range: RangeKey;
  segment: SegmentKey;
  createdAt: string;
}
