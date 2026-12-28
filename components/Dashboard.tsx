"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Account, RangeKey, SavedView, SegmentKey, ViewKey } from "@/lib/types";
import { ACCOUNTS, NOTIFICATIONS, PRODUCTS, RANGE_MAP, RANGES, SEGMENTS } from "@/lib/data";
import { accountsForSegment, applySegment, summarize } from "@/lib/analytics";
import { formatCurrency, formatInteger } from "@/lib/format";
import { Sparkline } from "./charts";
import { statusClass } from "./DataTable";
import {
  CustomersView,
  OverviewView,
  ProductsView,
  ReportsView,
  RevenueView,
  TeamView,
  viewTitle,
  type DashboardContext,
} from "./views";
import {
  BellIcon,
  CardIcon,
  ChartIcon,
  FunnelIcon,
  GridIcon,
  MoonIcon,
  ReportIcon,
  SearchIcon,
  SettingsIcon,
  SunIcon,
  UsersIcon,
} from "./icons";

const NAV: Array<{ key: ViewKey; label: string; icon: typeof GridIcon }> = [
  { key: "overview", label: "Overview", icon: GridIcon },
  { key: "revenue", label: "Revenue", icon: CardIcon },
  { key: "customers", label: "Customers", icon: UsersIcon },
  { key: "products", label: "Products", icon: FunnelIcon },
  { key: "reports", label: "Reports", icon: ReportIcon },
  { key: "team", label: "Team & settings", icon: SettingsIcon },
];

type Theme = "dark" | "light";

export function Dashboard() {
  const [view, setView] = useState<ViewKey>("overview");
  const [range, setRange] = useState<RangeKey>("30d");
  const [segment, setSegment] = useState<SegmentKey>("all");
  const [theme, setTheme] = useState<Theme>("dark");
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<Account | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [toast, setToast] = useState("");
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState(NOTIFICATIONS);
  const [savedViews, setSavedViews] = useState<SavedView[]>([]);
  const toastTimer = useRef<number | null>(null);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("pulseboard-theme");
    if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);
    try {
      const raw = window.localStorage.getItem("pulseboard-saved-views");
      if (raw) setSavedViews(JSON.parse(raw) as SavedView[]);
    } catch {
      setSavedViews([]);
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem("pulseboard-theme", theme);
  }, [theme]);

  useEffect(() => {
    window.localStorage.setItem("pulseboard-saved-views", JSON.stringify(savedViews));
  }, [savedViews]);

  useEffect(() => {
    if (selected) {
      setNoteDraft(selected.notes);
      drawerCloseRef.current?.focus();
    }
  }, [selected]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSelected(null);
        setSearchOpen(false);
        setNotificationsOpen(false);
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        document.getElementById("global-search")?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function notify(message: string) {
    setToast(message);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 3600);
  }

  function transition(update: () => void) {
    setLoading(true);
    window.setTimeout(() => {
      update();
      setLoading(false);
    }, 280);
  }

  const dataset = RANGE_MAP[range];
  const points = useMemo(() => applySegment(dataset.points, segment), [dataset, segment]);
  const summary = useMemo(() => summarize(points), [points]);
  const accounts = useMemo(() => accountsForSegment(ACCOUNTS, segment), [segment]);
  const segmentLabel = SEGMENTS.find((s) => s.key === segment)?.label ?? "All segments";
  const unread = notifications.filter((n) => n.unread).length;

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return { accounts: [], products: [] };
    return {
      accounts: ACCOUNTS.filter((a) =>
        [a.company, a.owner, a.plan, a.region].join(" ").toLowerCase().includes(q),
      ).slice(0, 5),
      products: PRODUCTS.filter((p) =>
        [p.name, p.category, p.description].join(" ").toLowerCase().includes(q),
      ).slice(0, 3),
    };
  }, [search]);

  const ctx: DashboardContext = {
    dataset,
    points,
    summary,
    segment,
    segmentLabel,
    accounts,
    allAccounts: ACCOUNTS,
    onSelectAccount: setSelected,
    notify,
    savedViews,
    onSaveView: (name) => {
      setSavedViews((current) => [
        {
          id: `view-${Date.now()}`,
          name,
          view,
          range,
          segment,
          createdAt: new Date().toISOString(),
        },
        ...current,
      ]);
      notify(`Saved view “${name}”.`);
    },
    onApplySavedView: (saved) => {
      transition(() => {
        setView(saved.view);
        setRange(saved.range);
        setSegment(saved.segment);
      });
      notify(`Applied saved view “${saved.name}”.`);
    },
    onDeleteSavedView: (id) => {
      setSavedViews((current) => current.filter((v) => v.id !== id));
      notify("Saved view deleted.");
    },
    theme,
    onToggleTheme: () => setTheme((t) => (t === "dark" ? "light" : "dark")),
  };

  const heading = viewTitle(view);

  return (
    <div className="app-shell" data-theme={theme}>
      <a className="skip-link" href="#main-content">
        Skip to dashboard content
      </a>

      <aside className="sidebar" aria-label="Primary">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <ChartIcon />
          </span>
          <span>
            <strong>Pulseboard</strong>
            <small>Analytics workspace</small>
          </span>
        </div>

        <nav className="side-nav" aria-label="Dashboard views">
          {NAV.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                className={view === item.key ? "nav-item nav-item-active" : "nav-item"}
                aria-current={view === item.key ? "page" : undefined}
                onClick={() => transition(() => setView(item.key))}
              >
                <Icon />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-card">
          <span className="sample-pill">Portfolio sample</span>
          <p>Fictional SaaS product and data, built to demonstrate front-end engineering.</p>
          <button type="button" className="btn btn-ghost btn-small" onClick={() => transition(() => setView("reports"))}>
            Open reports
          </button>
        </div>

        <div className="sidebar-user">
          <span className="avatar avatar-lg" aria-hidden="true">A</span>
          <span>
            <strong>Alireza Torabi</strong>
            <small>Front-End Developer</small>
          </span>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="global-search">
            <SearchIcon />
            <label className="sr-only" htmlFor="global-search">
              Search accounts and products
            </label>
            <input
              id="global-search"
              type="search"
              value={search}
              placeholder="Search accounts, products…  (Ctrl K)"
              autoComplete="off"
              onChange={(e) => {
                setSearch(e.target.value);
                setSearchOpen(true);
              }}
              onFocus={() => setSearchOpen(true)}
              onBlur={() => window.setTimeout(() => setSearchOpen(false), 160)}
              aria-expanded={searchOpen && search.trim().length > 0}
            />
            {searchOpen && search.trim() && (
              <div className="search-results" role="listbox" aria-label="Search results">
                {searchResults.accounts.length === 0 && searchResults.products.length === 0 ? (
                  <p className="search-empty">No matches for “{search.trim()}”.</p>
                ) : (
                  <>
                    {searchResults.accounts.map((account) => (
                      <button
                        key={account.id}
                        type="button"
                        role="option"
                        aria-selected="false"
                        onClick={() => {
                          setSelected(account);
                          setSearchOpen(false);
                        }}
                      >
                        <span className="avatar" aria-hidden="true">{account.company.charAt(0)}</span>
                        <span>
                          <strong>{account.company}</strong>
                          <small>{account.plan} · {account.region} · {formatCurrency(account.mrr)} MRR</small>
                        </span>
                      </button>
                    ))}
                    {searchResults.products.map((product) => (
                      <button
                        key={product.id}
                        type="button"
                        role="option"
                        aria-selected="false"
                        onClick={() => {
                          transition(() => setView("products"));
                          setSearchOpen(false);
                        }}
                      >
                        <span className="avatar avatar-product" aria-hidden="true">{product.name.charAt(0)}</span>
                        <span>
                          <strong>{product.name}</strong>
                          <small>{product.category} · {product.adoption}% adoption</small>
                        </span>
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>

          <div className="topbar-actions">
            <div className="popover-wrap">
              <button
                type="button"
                className="icon-btn"
                aria-label={`Notifications, ${unread} unread`}
                aria-expanded={notificationsOpen}
                onClick={() => setNotificationsOpen((open) => !open)}
              >
                <BellIcon />
                {unread > 0 && <span className="notif-dot" aria-hidden="true">{unread}</span>}
              </button>
              {notificationsOpen && (
                <div className="notifications-popover" role="dialog" aria-label="Notifications">
                  <div className="popover-head">
                    <strong>Notifications</strong>
                    <button
                      type="button"
                      className="text-btn"
                      onClick={() => setNotifications((current) => current.map((n) => ({ ...n, unread: false })))}
                    >
                      Mark all read
                    </button>
                  </div>
                  <ul>
                    {notifications.map((notification) => (
                      <li key={notification.id} className={notification.unread ? "notif-unread" : undefined}>
                        <span className={`notif-tone notif-${notification.tone}`} aria-hidden="true" />
                        <div>
                          <strong>{notification.title}</strong>
                          <p>{notification.detail}</p>
                          <time>{notification.time}</time>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <button
              type="button"
              className="icon-btn"
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              onClick={ctx.onToggleTheme}
            >
              {theme === "dark" ? <SunIcon /> : <MoonIcon />}
            </button>
            <span className="avatar avatar-lg" aria-hidden="true">A</span>
          </div>
        </header>

        <main id="main-content" className="content" tabIndex={-1}>
          <div className="page-head">
            <div>
              <p className="eyebrow">Pulseboard · Sample workspace</p>
              <h1>{heading.title}</h1>
              <p className="page-subtitle">{heading.subtitle}</p>
            </div>
            <div className="toolbar" aria-label="Dashboard filters">
              <div className="segmented" role="group" aria-label="Date range">
                {RANGES.map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    className={range === option.key ? "segmented-btn segmented-active" : "segmented-btn"}
                    aria-pressed={range === option.key}
                    onClick={() => transition(() => setRange(option.key))}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              <label className="select-field">
                <span className="sr-only">Customer segment</span>
                <select
                  value={segment}
                  onChange={(e) => transition(() => setSegment(e.target.value as SegmentKey))}
                >
                  {SEGMENTS.map((option) => (
                    <option key={option.key} value={option.key}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {loading ? (
            <div className="skeleton-grid" aria-busy="true" aria-label="Loading dashboard">
              <div className="skeleton skeleton-kpi" />
              <div className="skeleton skeleton-kpi" />
              <div className="skeleton skeleton-kpi" />
              <div className="skeleton skeleton-kpi" />
              <div className="skeleton skeleton-wide" />
              <div className="skeleton skeleton-half" />
              <div className="skeleton skeleton-half" />
            </div>
          ) : (
            <div className="view-stack" key={`${view}-${range}-${segment}`}>
              {view === "overview" && <OverviewView ctx={ctx} />}
              {view === "revenue" && <RevenueView ctx={ctx} />}
              {view === "customers" && <CustomersView ctx={ctx} />}
              {view === "products" && <ProductsView ctx={ctx} />}
              {view === "reports" && <ReportsView ctx={ctx} />}
              {view === "team" && <TeamView ctx={ctx} />}
            </div>
          )}

          <footer className="app-footer">
            Pulseboard is a portfolio sample by Alireza Torabi. All companies, people, and metrics are fictional.
          </footer>
        </main>
      </div>

      {selected && (
        <div className="drawer-backdrop" role="presentation" onClick={() => setSelected(null)}>
          <aside
            className="drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="drawer-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="drawer-head">
              <div className="company-cell">
                <span className="avatar avatar-lg" aria-hidden="true">{selected.company.charAt(0)}</span>
                <span>
                  <h2 id="drawer-title">{selected.company}</h2>
                  <small>{selected.owner} · {selected.region}</small>
                </span>
              </div>
              <button
                ref={drawerCloseRef}
                type="button"
                className="icon-btn"
                aria-label="Close account details"
                onClick={() => setSelected(null)}
              >
                ×
              </button>
            </div>

            <div className="drawer-badges">
              <span className="plan-pill">{selected.plan}</span>
              <span className={statusClass(selected.status)}>{selected.status}</span>
              <span className="muted">Last active {selected.lastActive}</span>
            </div>

            <div className="drawer-stats">
              <div>
                <span>MRR</span>
                <strong>{selected.mrr === 0 ? "Trial" : formatCurrency(selected.mrr)}</strong>
              </div>
              <div>
                <span>Seats</span>
                <strong>{formatInteger(selected.seats)}</strong>
              </div>
              <div>
                <span>Health score</span>
                <strong>{selected.health}/100</strong>
              </div>
              <div>
                <span>Annual value</span>
                <strong>{formatCurrency(selected.mrr * 12)}</strong>
              </div>
            </div>

            <section className="drawer-section" aria-labelledby="drawer-usage-heading">
              <h3 id="drawer-usage-heading">Usage trend</h3>
              <Sparkline
                values={selected.usageTrend}
                stroke="#38bdf8"
                label={`${selected.company} usage trend`}
              />
              <p>Weekly active-seat index across the last seven sample periods.</p>
            </section>

            <section className="drawer-section" aria-labelledby="drawer-notes-heading">
              <h3 id="drawer-notes-heading">Customer notes</h3>
              <label className="sr-only" htmlFor="account-notes">
                Notes for {selected.company}
              </label>
              <textarea
                id="account-notes"
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                rows={4}
              />
              <div className="drawer-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setSelected(null)}>
                  Close
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    notify(`Notes saved for ${selected.company} (sample workspace).`);
                    setSelected(null);
                  }}
                >
                  Save notes
                </button>
              </div>
            </section>
          </aside>
        </div>
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
