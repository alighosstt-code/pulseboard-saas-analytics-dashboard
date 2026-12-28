"use client";

import { useMemo, useState, type FormEvent } from "react";
import type {
  Account,
  Product,
  RangeDataset,
  SavedView,
  SegmentKey,
  SeriesPoint,
  TeamMember,
  ViewKey,
} from "@/lib/types";
import type { Summary } from "@/lib/analytics";
import { toCsv } from "@/lib/analytics";
import { ACTIVITY, CHANNELS, NOTIFICATIONS, PRODUCTS, TEAM, TRANSACTIONS } from "@/lib/data";
import { formatCompact, formatCurrency, formatDelta, formatInteger } from "@/lib/format";
import { ActivityBars, ChannelDonut, RevenueChart, Sparkline } from "./charts";
import { DataTable, statusClass } from "./DataTable";
import { ArrowDownIcon, ArrowUpIcon } from "./icons";

export interface DashboardContext {
  dataset: RangeDataset;
  points: SeriesPoint[];
  summary: Summary;
  segment: SegmentKey;
  segmentLabel: string;
  accounts: Account[];
  allAccounts: Account[];
  onSelectAccount: (account: Account) => void;
  notify: (message: string) => void;
  savedViews: SavedView[];
  onSaveView: (name: string) => void;
  onApplySavedView: (view: SavedView) => void;
  onDeleteSavedView: (id: string) => void;
  theme: "dark" | "light";
  onToggleTheme: () => void;
}

function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/* ------------------------------------------------------------------ */

function Delta({ value, invert = false }: { value: number; invert?: boolean }) {
  const good = invert ? value < 0 : value > 0;
  return (
    <span className={good ? "delta delta-good" : "delta delta-bad"}>
      {value >= 0 ? <ArrowUpIcon /> : <ArrowDownIcon />}
      {formatDelta(value)}
    </span>
  );
}

function KpiCards({ ctx }: { ctx: DashboardContext }) {
  const { dataset, points, summary } = ctx;
  const cards = [
    {
      label: "Total revenue",
      value: formatCurrency(summary.revenue),
      delta: dataset.deltas.revenue,
      spark: points.map((p) => p.revenue),
      stroke: "#38bdf8",
    },
    {
      label: "Active users",
      value: formatInteger(summary.activeUsers),
      delta: dataset.deltas.activeUsers,
      spark: points.map((p) => p.activeUsers),
      stroke: "#a78bfa",
    },
    {
      label: "Conversions",
      value: formatInteger(summary.conversions),
      delta: dataset.deltas.conversions,
      spark: points.map((p) => p.conversions),
      stroke: "#34d399",
    },
    {
      label: "Churn rate",
      value: `${dataset.churnRate.toFixed(1)}%`,
      delta: dataset.deltas.churn,
      invert: true,
      spark: points.map((p) => p.conversions / Math.max(1, p.activeUsers)),
      stroke: "#fbbf24",
    },
  ];
  return (
    <div className="kpi-grid">
      {cards.map((card) => (
        <article className="card kpi-card" key={card.label}>
          <div className="kpi-top">
            <span className="kpi-label">{card.label}</span>
            <Delta value={card.delta} invert={card.invert} />
          </div>
          <strong className="kpi-value">{card.value}</strong>
          <Sparkline values={card.spark} stroke={card.stroke} label={`${card.label} trend`} />
          <span className="kpi-caption">
            {dataset.caption} · {ctx.segmentLabel} · vs. previous period
          </span>
        </article>
      ))}
    </div>
  );
}

function ActivityFeed() {
  const kindLabel: Record<string, string> = {
    signup: "New",
    upgrade: "Upgrade",
    payment: "Payment",
    alert: "Alert",
    invite: "Team",
    report: "Report",
  };
  return (
    <section className="card" aria-labelledby="activity-heading">
      <div className="card-head">
        <div>
          <h2 id="activity-heading">Recent activity</h2>
          <p className="card-subtitle">Latest events across the sample workspace</p>
        </div>
      </div>
      <ul className="activity-list">
        {ACTIVITY.map((item) => (
          <li key={item.id}>
            <span className={`activity-kind activity-${item.kind}`}>{kindLabel[item.kind]}</span>
            <div>
              <strong>{item.title}</strong>
              <p>{item.detail}</p>
            </div>
            <time>{item.time}</time>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function OverviewView({ ctx }: { ctx: DashboardContext }) {
  return (
    <>
      <KpiCards ctx={ctx} />
      <section className="card chart-card" aria-labelledby="revenue-heading">
        <div className="card-head">
          <div>
            <h2 id="revenue-heading">Revenue overview</h2>
            <p className="card-subtitle">
              {ctx.dataset.caption} · {ctx.segmentLabel} · hover or tab through points for detail
            </p>
          </div>
          <div className="chart-legend">
            <span className="legend-dot" style={{ background: "#38bdf8" }} aria-hidden="true" />
            Revenue
          </div>
        </div>
        <RevenueChart points={ctx.points} />
      </section>

      <div className="grid-2">
        <section className="card" aria-labelledby="conversions-heading">
          <div className="card-head">
            <div>
              <h2 id="conversions-heading">Conversions by period</h2>
              <p className="card-subtitle">
                {formatInteger(ctx.summary.conversions)} total · {ctx.summary.conversionRate.toFixed(1)}% of active users
              </p>
            </div>
          </div>
          <ActivityBars points={ctx.points} />
        </section>
        <section className="card" aria-labelledby="channels-heading">
          <div className="card-head">
            <div>
              <h2 id="channels-heading">Acquisition channels</h2>
              <p className="card-subtitle">Share of new workspaces (sample mix)</p>
            </div>
          </div>
          <ChannelDonut channels={CHANNELS} />
        </section>
      </div>

      <div className="grid-main-side">
        <DataTable accounts={ctx.accounts} onSelect={ctx.onSelectAccount} pageSize={5} title="Top customer accounts" />
        <ActivityFeed />
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */

export function RevenueView({ ctx }: { ctx: DashboardContext }) {
  const [status, setStatus] = useState("All statuses");
  const transactions = useMemo(
    () => TRANSACTIONS.filter((t) => status === "All statuses" || t.status === status),
    [status],
  );
  const planBreakdown = useMemo(() => {
    const plans = ["Enterprise", "Scale", "Growth", "Starter"] as const;
    const rows = plans.map((plan) => ({
      plan,
      mrr: ctx.allAccounts.filter((a) => a.plan === plan).reduce((s, a) => s + a.mrr, 0),
      accounts: ctx.allAccounts.filter((a) => a.plan === plan).length,
    }));
    const max = Math.max(...rows.map((r) => r.mrr), 1);
    return rows.map((r) => ({ ...r, width: (r.mrr / max) * 100 }));
  }, [ctx.allAccounts]);

  function exportTransactions() {
    download(
      "pulseboard-transactions-sample.csv",
      toCsv(
        transactions.map((t) => ({
          id: t.id,
          company: t.company,
          description: t.description,
          amount_usd: t.amount,
          status: t.status,
          date: t.date,
          method: t.method,
        })),
      ),
      "text/csv",
    );
    ctx.notify("Transactions exported as CSV (sample data).");
  }

  return (
    <>
      <KpiCards ctx={ctx} />
      <div className="grid-main-side">
        <section className="card chart-card" aria-labelledby="revenue-detail-heading">
          <div className="card-head">
            <div>
              <h2 id="revenue-detail-heading">Revenue trend</h2>
              <p className="card-subtitle">
                {ctx.dataset.caption} · {ctx.segmentLabel} · average {formatCurrency(ctx.summary.averageRevenuePerUser)} per active user
              </p>
            </div>
            <button type="button" className="btn btn-primary btn-small" onClick={exportTransactions}>
              Export CSV
            </button>
          </div>
          <RevenueChart points={ctx.points} />
        </section>
        <section className="card" aria-labelledby="plan-mix-heading">
          <div className="card-head">
            <div>
              <h2 id="plan-mix-heading">MRR by plan</h2>
              <p className="card-subtitle">Current sample account mix</p>
            </div>
          </div>
          <ul className="breakdown-list">
            {planBreakdown.map((row) => (
              <li key={row.plan}>
                <div className="breakdown-row">
                  <span>{row.plan}</span>
                  <strong>{formatCurrency(row.mrr)}</strong>
                </div>
                <div className="breakdown-track" aria-hidden="true">
                  <span style={{ width: `${row.width}%` }} />
                </div>
                <small>{row.accounts} accounts</small>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="card table-card" aria-labelledby="transactions-heading">
        <div className="card-head table-head">
          <div>
            <h2 id="transactions-heading">Recent transactions</h2>
            <p className="card-subtitle">{transactions.length} sample transactions in view</p>
          </div>
          <label className="select-field">
            <span className="sr-only">Filter transactions by status</span>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              {["All statuses", "Paid", "Pending", "Failed", "Refunded"].map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Company</th>
                <th scope="col">Description</th>
                <th scope="col" className="num">Amount</th>
                <th scope="col">Status</th>
                <th scope="col">Date</th>
                <th scope="col">Method</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((t) => (
                <tr key={t.id} className="data-row">
                  <td><strong>{t.company}</strong><small className="cell-sub">{t.id}</small></td>
                  <td>{t.description}</td>
                  <td className="num">{formatCurrency(t.amount)}</td>
                  <td>
                    <span className={t.status === "Paid" ? "badge badge-green" : t.status === "Pending" ? "badge badge-blue" : t.status === "Failed" ? "badge badge-red" : "badge badge-gray"}>
                      {t.status}
                    </span>
                  </td>
                  <td className="muted">{t.date}</td>
                  <td className="muted">{t.method}</td>
                </tr>
              ))}
              {transactions.length === 0 && (
                <tr>
                  <td colSpan={6} className="empty-state">
                    <strong>No transactions with this status.</strong>
                    <span>Choose another status to see sample billing activity.</span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

/* ------------------------------------------------------------------ */

export function CustomersView({ ctx }: { ctx: DashboardContext }) {
  const atRisk = ctx.accounts.filter((a) => a.status === "At risk").length;
  const trials = ctx.accounts.filter((a) => a.status === "Trial").length;
  const seats = ctx.accounts.reduce((s, a) => s + a.seats, 0);
  const mrr = ctx.accounts.reduce((s, a) => s + a.mrr, 0);
  const stats = [
    { label: "Accounts in segment", value: formatInteger(ctx.accounts.length) },
    { label: "Monthly recurring revenue", value: formatCurrency(mrr) },
    { label: "Total seats", value: formatInteger(seats) },
    { label: "Trials / at risk", value: `${trials} / ${atRisk}` },
  ];
  return (
    <>
      <div className="stat-strip">
        {stats.map((stat) => (
          <article className="card stat-card" key={stat.label}>
            <span>{stat.label}</span>
            <strong>{stat.value}</strong>
          </article>
        ))}
      </div>
      <DataTable accounts={ctx.accounts} onSelect={ctx.onSelectAccount} pageSize={8} />
      <p className="hint-text">Select “Details” on any account to open its drill-down drawer.</p>
    </>
  );
}

/* ------------------------------------------------------------------ */

export function ProductsView({ ctx }: { ctx: DashboardContext }) {
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [category, setCategory] = useState("All categories");
  const categories = ["All categories", ...Array.from(new Set(PRODUCTS.map((p) => p.category)))];
  const visible = products.filter((p) => category === "All categories" || p.category === category);

  function toggle(id: string) {
    setProducts((current) =>
      current.map((p) => {
        if (p.id !== id) return p;
        ctx.notify(`${p.name} ${p.enabled ? "disabled" : "enabled"} in this sample workspace.`);
        return { ...p, enabled: !p.enabled };
      }),
    );
  }

  return (
    <>
      <div className="section-toolbar">
        <p className="hint-text">Product adoption across the sample customer base. Toggles update local demo state only.</p>
        <label className="select-field">
          <span className="sr-only">Filter products by category</span>
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {categories.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="product-grid">
        {visible.map((product) => (
          <article className="card product-card" key={product.id}>
            <div className="product-top">
              <span className="plan-pill">{product.category}</span>
              <button
                type="button"
                role="switch"
                aria-checked={product.enabled}
                aria-label={`${product.name} ${product.enabled ? "enabled" : "disabled"}`}
                className={product.enabled ? "switch switch-on" : "switch"}
                onClick={() => toggle(product.id)}
              >
                <span />
              </button>
            </div>
            <h2>{product.name}</h2>
            <p>{product.description}</p>
            <div className="product-metrics">
              <div>
                <span>Adoption</span>
                <strong>{product.adoption}%</strong>
              </div>
              <div>
                <span>Active accounts</span>
                <strong>{formatCompact(product.activeAccounts)}</strong>
              </div>
              <div>
                <span>Revenue share</span>
                <strong>{product.revenueShare}%</strong>
              </div>
              <div>
                <span>Trend</span>
                <strong className="trend-up">+{product.trend}%</strong>
              </div>
            </div>
            <div className="breakdown-track" aria-hidden="true">
              <span style={{ width: `${product.adoption}%` }} />
            </div>
          </article>
        ))}
        {visible.length === 0 && (
          <div className="card empty-card">
            <strong>No products in this category.</strong>
            <span>Choose another category to explore the sample catalog.</span>
          </div>
        )}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */

const REPORT_METRICS = ["Revenue", "Active users", "Conversions", "Conversion rate", "Churn rate"] as const;

export function ReportsView({ ctx }: { ctx: DashboardContext }) {
  const [name, setName] = useState("");
  const [metrics, setMetrics] = useState<string[]>(["Revenue", "Active users", "Conversions"]);
  const [format, setFormat] = useState<"csv" | "json">("csv");

  function toggleMetric(metric: string) {
    setMetrics((current) =>
      current.includes(metric) ? current.filter((m) => m !== metric) : [...current, metric],
    );
  }

  function exportReport() {
    const rows = ctx.points.map((point) => {
      const row: Record<string, string | number> = { period: point.label };
      if (metrics.includes("Revenue")) row.revenue_usd = point.revenue;
      if (metrics.includes("Active users")) row.active_users = point.activeUsers;
      if (metrics.includes("Conversions")) row.conversions = point.conversions;
      if (metrics.includes("Conversion rate"))
        row.conversion_rate_pct = Number(((point.conversions / Math.max(1, point.activeUsers)) * 100).toFixed(2));
      if (metrics.includes("Churn rate")) row.churn_rate_pct = ctx.dataset.churnRate;
      return row;
    });
    if (format === "csv") {
      download("pulseboard-report-sample.csv", toCsv(rows), "text/csv");
    } else {
      download(
        "pulseboard-report-sample.json",
        JSON.stringify({ sample: true, range: ctx.dataset.caption, segment: ctx.segmentLabel, rows }, null, 2),
        "application/json",
      );
    }
    ctx.notify(`Report exported as ${format.toUpperCase()} (sample data).`);
  }

  function saveView(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    ctx.onSaveView(trimmed);
    setName("");
  }

  return (
    <div className="grid-main-side">
      <section className="card" aria-labelledby="report-builder-heading">
        <div className="card-head">
          <div>
            <h2 id="report-builder-heading">Report builder</h2>
            <p className="card-subtitle">
              {ctx.dataset.caption} · {ctx.segmentLabel} · exports use fictional sample data
            </p>
          </div>
        </div>
        <fieldset className="metric-picker">
          <legend>Metrics</legend>
          {REPORT_METRICS.map((metric) => (
            <label key={metric} className="check-chip">
              <input
                type="checkbox"
                checked={metrics.includes(metric)}
                onChange={() => toggleMetric(metric)}
              />
              {metric}
            </label>
          ))}
        </fieldset>
        <div className="report-preview" aria-live="polite">
          <div>
            <span>Revenue</span>
            <strong>{formatCurrency(ctx.summary.revenue)}</strong>
          </div>
          <div>
            <span>Active users</span>
            <strong>{formatInteger(ctx.summary.activeUsers)}</strong>
          </div>
          <div>
            <span>Conversions</span>
            <strong>{formatInteger(ctx.summary.conversions)}</strong>
          </div>
          <div>
            <span>Conversion rate</span>
            <strong>{ctx.summary.conversionRate.toFixed(1)}%</strong>
          </div>
        </div>
        <div className="report-actions">
          <label className="select-field">
            <span className="sr-only">Export format</span>
            <select value={format} onChange={(e) => setFormat(e.target.value as "csv" | "json")}>
              <option value="csv">CSV</option>
              <option value="json">JSON</option>
            </select>
          </label>
          <button type="button" className="btn btn-primary" disabled={metrics.length === 0} onClick={exportReport}>
            Export report
          </button>
          {metrics.length === 0 && <span className="hint-text">Select at least one metric to export.</span>}
        </div>
      </section>

      <section className="card" aria-labelledby="saved-views-heading">
        <div className="card-head">
          <div>
            <h2 id="saved-views-heading">Saved views</h2>
            <p className="card-subtitle">Stored locally in your browser</p>
          </div>
        </div>
        <form className="inline-form" onSubmit={saveView}>
          <label className="sr-only" htmlFor="saved-view-name">Saved view name</label>
          <input
            id="saved-view-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name this view…"
            maxLength={48}
          />
          <button type="submit" className="btn btn-primary btn-small" disabled={!name.trim()}>
            Save
          </button>
        </form>
        {ctx.savedViews.length === 0 ? (
          <div className="empty-card empty-card-inline">
            <strong>No saved views yet.</strong>
            <span>Save the current range and segment to reopen this exact analysis later.</span>
          </div>
        ) : (
          <ul className="saved-view-list">
            {ctx.savedViews.map((view) => (
              <li key={view.id}>
                <button type="button" className="saved-view-main" onClick={() => ctx.onApplySavedView(view)}>
                  <strong>{view.name}</strong>
                  <span>
                    {view.view} · {view.range} · {view.segment}
                  </span>
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-small"
                  onClick={() => ctx.onDeleteSavedView(view.id)}
                  aria-label={`Delete saved view ${view.name}`}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function TeamView({ ctx }: { ctx: DashboardContext }) {
  const [members, setMembers] = useState<TeamMember[]>(TEAM);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<TeamMember["role"]>("Analyst");
  const [error, setError] = useState("");
  const [digest, setDigest] = useState(true);
  const [alerts, setAlerts] = useState(true);
  const [publicProfile, setPublicProfile] = useState(false);

  function invite(event: FormEvent) {
    event.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("Enter a valid email address.");
      return;
    }
    if (members.some((m) => m.email.toLowerCase() === trimmed)) {
      setError("That email is already on the team.");
      return;
    }
    setMembers((current) => [
      ...current,
      {
        id: `team-${Date.now()}`,
        name: trimmed.split("@")[0].replace(/[._-]/g, " "),
        email: trimmed,
        role,
        status: "Invited",
        lastActive: "Invite just sent",
      },
    ]);
    setEmail("");
    setError("");
    ctx.notify(`Invitation prepared for ${trimmed} (sample workspace).`);
  }

  const settings = [
    {
      label: "Weekly performance digest",
      detail: "Revenue, retention, and product usage every Monday.",
      value: digest,
      toggle: () => setDigest((v) => !v),
    },
    {
      label: "At-risk account alerts",
      detail: "Notify admins when account health drops sharply.",
      value: alerts,
      toggle: () => setAlerts((v) => !v),
    },
    {
      label: "Public sample profile",
      detail: "Show this portfolio workspace in shared demo links.",
      value: publicProfile,
      toggle: () => setPublicProfile((v) => !v),
    },
  ];

  return (
    <div className="grid-main-side">
      <section className="card" aria-labelledby="team-heading">
        <div className="card-head">
          <div>
            <h2 id="team-heading">Team members</h2>
            <p className="card-subtitle">{members.length} people in the sample workspace</p>
          </div>
        </div>
        <ul className="team-list">
          {members.map((member) => (
            <li key={member.id}>
              <span className="avatar" aria-hidden="true">{member.name.charAt(0).toUpperCase()}</span>
              <div className="team-main">
                <strong>{member.name}</strong>
                <small>{member.email}</small>
              </div>
              <span className="plan-pill">{member.role}</span>
              <span className={member.status === "Active" ? "badge badge-green" : "badge badge-blue"}>
                {member.status}
              </span>
              <span className="muted team-last">{member.lastActive}</span>
            </li>
          ))}
        </ul>
        <form className="invite-form" onSubmit={invite} noValidate>
          <label className="sr-only" htmlFor="invite-email">Invite email</label>
          <input
            id="invite-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="teammate@company.com"
            aria-describedby={error ? "invite-error" : undefined}
          />
          <label className="sr-only" htmlFor="invite-role">Invite role</label>
          <select id="invite-role" value={role} onChange={(e) => setRole(e.target.value as TeamMember["role"])}>
            <option>Admin</option>
            <option>Analyst</option>
            <option>Viewer</option>
          </select>
          <button type="submit" className="btn btn-primary btn-small">Invite</button>
        </form>
        {error && (
          <p className="form-error" id="invite-error" role="alert">
            {error}
          </p>
        )}
      </section>

      <section className="card" aria-labelledby="settings-heading">
        <div className="card-head">
          <div>
            <h2 id="settings-heading">Workspace settings</h2>
            <p className="card-subtitle">Preferences for this sample workspace</p>
          </div>
        </div>
        <ul className="settings-list">
          {settings.map((setting) => (
            <li key={setting.label}>
              <div>
                <strong>{setting.label}</strong>
                <p>{setting.detail}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={setting.value}
                aria-label={setting.label}
                className={setting.value ? "switch switch-on" : "switch"}
                onClick={setting.toggle}
              >
                <span />
              </button>
            </li>
          ))}
          <li>
            <div>
              <strong>Appearance</strong>
              <p>Currently using the {ctx.theme} theme.</p>
            </div>
            <button type="button" className="btn btn-ghost btn-small" onClick={ctx.onToggleTheme}>
              Switch to {ctx.theme === "dark" ? "light" : "dark"}
            </button>
          </li>
        </ul>
        <div className="sample-note">
          <strong>Portfolio sample</strong>
          <p>
            Pulseboard is a fictional product created to demonstrate front-end engineering. All
            companies, people, and metrics are invented.
          </p>
        </div>
      </section>
    </div>
  );
}

export function viewTitle(view: ViewKey): { title: string; subtitle: string } {
  switch (view) {
    case "overview":
      return { title: "Overview", subtitle: "Revenue, engagement, and customer health at a glance." };
    case "revenue":
      return { title: "Revenue", subtitle: "Subscription performance, plan mix, and billing activity." };
    case "customers":
      return { title: "Customers", subtitle: "Search, filter, and drill into sample customer accounts." };
    case "products":
      return { title: "Products", subtitle: "Adoption and revenue contribution across the product suite." };
    case "reports":
      return { title: "Reports", subtitle: "Build exports and save reusable analysis views." };
    case "team":
      return { title: "Team & settings", subtitle: "Manage sample teammates and workspace preferences." };
  }
}

export { statusClass };
export { NOTIFICATIONS };
