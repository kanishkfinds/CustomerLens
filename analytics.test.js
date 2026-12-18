import { test } from "node:test";
import assert from "node:assert/strict";
import { profiles, clean, day, predict, demo } from "./analytics.js";
test("line aggregation, deduplication and date validation", () => {
  const a = ["A", "1", "2025-01-01", 10];
  let result = clean([
    a,
    a,
    [...a.slice(0, 3), 20],
    ["B", "2", "2025-02-31", 12],
    ["D", "C44", "2025-03-01", 8],
    ["E", "4", "2025-04-01", null, 2, 7],
  ]);
  assert.deepEqual(
    result.rows.map((o) => o.value),
    [30, 14],
  );
  assert.equal(result.invalid, 2);
  assert.equal(result.duplicates, 1);
});
test("historical snapshots exclude future orders and respect inactivity boundaries", () => {
  let rows = [
    { id: "A", t: 0, value: 10 },
    { id: "A", t: 92 * day, value: 20 },
  ];
  assert.equal(profiles(rows, 90 * day)[0].segment, 7);
  assert.equal(profiles(rows, 91 * day)[0].segment, 4);
  assert.equal(profiles(rows, 92 * day)[0].total, 30);
  assert.equal(predict(rows, 92 * day, 90, []), null);
});
test("model scores only active customers and has bounded outputs", () => {
  let a = demo(),
    end = a.at(-1).t,
    p = profiles(a, end),
    m = predict(a, end, 90, p);
  assert.equal(p.length, 9000);
  assert.equal(a.length, 38015);
  assert.ok(m.accuracy > m.base);
  assert.ok(
    p.every((c) =>
      c.d > 90 ? c.risk === undefined : c.risk >= 0 && c.risk <= 1,
    ),
  );
});
