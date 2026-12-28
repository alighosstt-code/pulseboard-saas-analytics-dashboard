import assert from "node:assert/strict";
import test from "node:test";
import {
  accountsForSegment,
  applySegment,
  filterAccounts,
  paginate,
  sortAccounts,
  summarize,
  toCsv,
} from "../lib/analytics.ts";
import type { Account, SeriesPoint } from "../lib/types.ts";

const points: SeriesPoint[] = [
  { label: "A", revenue: 1000, activeUsers: 100, conversions: 10 },
  { label: "B", revenue: 3000, activeUsers: 300, conversions: 45 },
];

const accounts: Account[] = [
  {
    id: "1", company: "Beta", owner: "Ana", plan: "Growth", status: "Active",
    mrr: 500, seats: 10, health: 80, lastActive: "now", region: "Europe",
    usageTrend: [1, 2], notes: "",
  },
  {
    id: "2", company: "Alpha", owner: "Ben", plan: "Enterprise", status: "At risk",
    mrr: 9000, seats: 90, health: 55, lastActive: "now", region: "Asia Pacific",
    usageTrend: [3, 2], notes: "",
  },
  {
    id: "3", company: "Gamma", owner: "Cid", plan: "Growth", status: "Trial",
    mrr: 0, seats: 5, health: 70, lastActive: "now", region: "Europe",
    usageTrend: [1, 3], notes: "",
  },
];

test("summarize totals and derived rates", () => {
  const summary = summarize(points);
  assert.equal(summary.revenue, 4000);
  assert.equal(summary.activeUsers, 400);
  assert.equal(summary.conversions, 55);
  assert.ok(Math.abs(summary.conversionRate - 13.75) < 1e-9);
  assert.equal(summary.averageRevenuePerUser, 10);
});

test("applySegment scales fictional series deterministically", () => {
  const scaled = applySegment(points, "enterprise");
  assert.equal(scaled[0].revenue, 460);
  assert.equal(scaled[1].activeUsers, 138);
  assert.deepEqual(applySegment(points, "all"), points);
});

test("segment and account filters compose", () => {
  assert.equal(accountsForSegment(accounts, "growth").length, 2);
  assert.deepEqual(
    filterAccounts(accounts, { query: "europe", plan: "Growth", status: "Trial" }).map((a) => a.id),
    ["3"],
  );
  assert.equal(filterAccounts(accounts, { query: "missing" }).length, 0);
});

test("sorting does not mutate the input", () => {
  const sorted = sortAccounts(accounts, "mrr", "desc");
  assert.deepEqual(sorted.map((a) => a.id), ["2", "1", "3"]);
  assert.deepEqual(accounts.map((a) => a.id), ["1", "2", "3"]);
});

test("paginate clamps out-of-range pages", () => {
  const page = paginate([1, 2, 3, 4, 5], 99, 2);
  assert.equal(page.page, 3);
  assert.equal(page.pageCount, 3);
  assert.deepEqual(page.items, [5]);
});

test("toCsv escapes commas and quotes", () => {
  assert.equal(
    toCsv([{ company: 'A, "B"', mrr: 10 }]),
    'company,mrr\n"A, ""B""",10',
  );
  assert.equal(toCsv([]), "");
});
