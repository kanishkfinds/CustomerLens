import { demo, profiles, day, iso, predict } from "../analytics.js";
import assert from "node:assert/strict";
const rows = demo(),
  end = rows.at(-1).t;
const percent = (x) => (Number.isFinite(x) ? (100 * x).toFixed(1) + "%" : "—");
const results = [];
for (const horizon of [30, 60, 90, 180, 365]) {
  const snapshot = end - horizon * day;
  // Score historical profiles with the same weights used by the dashboard.
  const people = profiles(rows, snapshot),
    model = predict(rows, end, horizon, people);
  const returned = new Set(rows.filter((o) => o.t > snapshot).map((o) => o.id));
  for (const cutoff of [0.5, 0.7]) {
    let tp = 0,
      fp = 0,
      fn = 0,
      tn = 0;
    for (const c of people) {
      if (c.risk == null) continue;
      if (c.risk >= cutoff) {
        if (returned.has(c.id)) fp++;
        else tp++;
      } else if (returned.has(c.id)) tn++;
      else fn++;
    }
    const count = tp + fp + fn + tn,
      accuracy = (tp + tn) / count;
    assert.equal(count, model.count);
    if (cutoff === 0.5) assert.equal(accuracy, model.accuracy);
    results.push({
      horizon,
      snapshot: iso(snapshot),
      cutoff,
      count,
      accuracy: percent(accuracy),
      baseline: percent(model.base),
      precision: percent(tp / (tp + fp)),
      recall: percent(tp / (tp + fn)),
      tp,
      fp,
      fn,
      tn,
    });
  }
}
console.table(results);
