"use client";

import { useEffect, useMemo, useState } from "react";
import type { Account, AccountStatus, Plan } from "@/lib/types";
import { filterAccounts, paginate, sortAccounts, type AccountSortKey } from "@/lib/analytics";
import { formatCurrency, formatInteger } from "@/lib/format";
import { SearchIcon, SortIcon } from "./icons";

type SortDirection = "asc" | "desc";

const PLANS: Array<"All plans" | Plan> = ["All plans", "Starter", "Growth", "Scale", "Enterprise"];
const STATUSES: Array<"All statuses" | AccountStatus> = [
  "All statuses",
  "Active",
  "Trial",
  "At risk",
  "Paused",
];

export function statusClass(status: AccountStatus): string {
  switch (status) {
    case "Active":
      return "badge badge-green";
    case "Trial":
      return "badge badge-blue";
    case "At risk":
      return "badge badge-amber";
    case "Paused":
      return "badge badge-gray";
  }
}

function healthClass(health: number): string {
  if (health >= 85) return "health-fill health-good";
  if (health >= 65) return "health-fill health-mid";
  return "health-fill health-low";
}

export function DataTable({
  accounts,
  onSelect,
  pageSize = 6,
  title = "Customer accounts",
}: {
  accounts: Account[];
  onSelect?: (account: Account) => void;
  pageSize?: number;
  title?: string;
}) {
  const [query, setQuery] = useState("");
  const [plan, setPlan] = useState<(typeof PLANS)[number]>("All plans");
  const [status, setStatus] = useState<(typeof STATUSES)[number]>("All statuses");
  const [sortKey, setSortKey] = useState<AccountSortKey>("mrr");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [query, plan, status, accounts]);

  const filtered = useMemo(
    () => sortAccounts(filterAccounts(accounts, { query, plan, status }), sortKey, sortDirection),
    [accounts, plan, query, sortDirection, sortKey, status],
  );
  const pageData = paginate(filtered, page, pageSize);
  const rows = pageData.items;
  const totalMrr = filtered.reduce((sum, row) => sum + row.mrr, 0);

  function toggleSort(key: AccountSortKey) {
    if (key === sortKey) {
      setSortDirection((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDirection(key === "company" ? "asc" : "desc");
    }
  }

  function sortHeader(label: string, key: AccountSortKey, numeric = false) {
    const active = sortKey === key;
    return (
      <th
        scope="col"
        className={numeric ? "num" : undefined}
        aria-sort={active ? (sortDirection === "asc" ? "ascending" : "descending") : undefined}
      >
        <button
          type="button"
          className={active ? "th-sort th-sort-active" : "th-sort"}
          onClick={() => toggleSort(key)}
          aria-label={`Sort by ${label}${active ? `, currently ${sortDirection === "asc" ? "ascending" : "descending"}` : ""}`}
        >
          {label}
          <SortIcon />
        </button>
      </th>
    );
  }

  return (
    <section className="card table-card" aria-labelledby="accounts-heading">
      <div className="card-head table-head">
        <div>
          <h2 id="accounts-heading">{title}</h2>
          <p className="card-subtitle">
            {filtered.length} of {accounts.length} accounts · {formatCurrency(totalMrr)} MRR in view
          </p>
        </div>
        <div className="table-controls">
          <label className="search-field">
            <SearchIcon />
            <span className="sr-only">Search accounts</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search company, owner, region…"
            />
          </label>
          <label className="select-field">
            <span className="sr-only">Filter by plan</span>
            <select value={plan} onChange={(event) => setPlan(event.target.value as typeof plan)}>
              {PLANS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <label className="select-field">
            <span className="sr-only">Filter by status</span>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value as typeof status)}
            >
              {STATUSES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              {sortHeader("Company", "company")}
              <th scope="col">Plan</th>
              <th scope="col">Status</th>
              {sortHeader("MRR", "mrr", true)}
              {sortHeader("Seats", "seats", true)}
              {sortHeader("Health", "health", true)}
              <th scope="col">Last active</th>
              <th scope="col">
                <span className="sr-only">Open details</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((account) => (
              <tr key={account.id} className="data-row">
                <td>
                  <div className="company-cell">
                    <span className="avatar" aria-hidden="true">
                      {account.company.charAt(0)}
                    </span>
                    <span>
                      <strong>{account.company}</strong>
                      <small>
                        {account.owner} · {account.region}
                      </small>
                    </span>
                  </div>
                </td>
                <td>
                  <span className="plan-pill">{account.plan}</span>
                </td>
                <td>
                  <span className={statusClass(account.status)}>{account.status}</span>
                </td>
                <td className="num">{account.mrr === 0 ? "—" : formatCurrency(account.mrr)}</td>
                <td className="num">{formatInteger(account.seats)}</td>
                <td className="num">
                  <span className="health-cell">
                    <span className="health-track" aria-hidden="true">
                      <span className={healthClass(account.health)} style={{ width: `${account.health}%` }} />
                    </span>
                    {account.health}
                  </span>
                </td>
                <td className="muted">{account.lastActive}</td>
                <td>
                  {onSelect && (
                    <button
                      type="button"
                      className="row-action"
                      onClick={() => onSelect(account)}
                      aria-label={`Open details for ${account.company}`}
                    >
                      Details
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="empty-state">
                  <strong>No accounts match these filters.</strong>
                  <span>Try clearing the search or choosing another plan or status.</span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-small"
                    onClick={() => {
                      setQuery("");
                      setPlan("All plans");
                      setStatus("All statuses");
                    }}
                  >
                    Clear filters
                  </button>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="pagination" aria-label="Accounts pagination">
        <span>
          Page {pageData.page} of {pageData.pageCount}
        </span>
        <div className="pagination-actions">
          <button
            type="button"
            className="btn btn-ghost btn-small"
            disabled={pageData.page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </button>
          {Array.from({ length: pageData.pageCount }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              className={n === pageData.page ? "page-btn page-btn-active" : "page-btn"}
              aria-current={n === pageData.page ? "page" : undefined}
              onClick={() => setPage(n)}
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            className="btn btn-ghost btn-small"
            disabled={pageData.page >= pageData.pageCount}
            onClick={() => setPage((p) => Math.min(pageData.pageCount, p + 1))}
          >
            Next
          </button>
        </div>
      </div>
    </section>
  );
}
