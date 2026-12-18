export const day = 86400000,
  iso = (t) => new Date(t).toISOString().slice(0, 10),
  month = (t) => iso(t).slice(0, 7),
  sum = (a, f = (x) => x) => a.reduce((s, x) => s + f(x), 0);
export function demo() {
  let seed = 324,
    r = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    rows = [];
  for (let i = 0; i < 9000; i++) {
    let t = Date.UTC(2023, 0, 1) + Math.floor(r() ** 0.72 * 1095) * day,
      p = r(),
      price = 24 + r() * 95;
    while (t < Date.UTC(2026, 0, 1)) {
      rows.push({
        id: "CL-" + (10001 + i),
        order: "O" + (100000 + rows.length),
        t,
        value: Math.round(
          price *
            (0.6 + r()) *
            [
              1, 0.89, 1.12, 1.05, 1.28, 1.09, 1.16, 1.38, 1.23, 1.34, 1.64,
              1.52,
            ][new Date(t).getUTCMonth()] *
            (1 + (new Date(t).getUTCFullYear() - 2023) * 0.11),
        ),
      });
      if (r() > 0.39 + p * 0.59) break;
      t += Math.ceil(7 + r() * 105 * (1.2 - p)) * day;
    }
  }
  return rows.sort((a, b) => a.t - b.t);
}
export const names = [
  "Champions",
  "Loyal",
  "Potential loyalists",
  "New customers",
  "At risk",
  "Lost",
  "Promising",
  "Needs attention",
];
export function profiles(rows, end) {
  let map = new Map();
  for (let o of rows) {
    if (o.t > end) break;
    if (!map.has(o.id)) map.set(o.id, { id: o.id, orders: [], total: 0 });
    let c = map.get(o.id);
    c.orders.push(o);
    c.total += o.value;
  }
  return [...map.values()].map((c) => {
    let n = c.orders.length,
      last = c.orders.at(-1).t,
      first = c.orders[0].t,
      d = (end - last) / day;
    let segment =
      d > 180
        ? 5
        : d > 90
          ? 4
          : d > 60
            ? 7
            : n >= 5 && c.total >= 350
              ? 0
              : n >= 3
                ? 1
                : n === 2
                  ? 2
                  : d <= 30
                    ? 3
                    : 6;
    return { ...c, n, d, first, last, segment };
  });
}
// Fit a logistic model at historical cutoffs. Labels use only the following horizon.
export function predict(rows, end, h, people) {
  let features = (c) => [
    1,
    c.d / h,
    Math.log(c.n),
    Math.log1p(c.total / c.n) / 5,
    (c.last - c.first) / day / 365,
  ];
  let w = [0, 0, 0, 0, 0],
    score = (x) => 1 / (1 + Math.exp(-x.reduce((s, v, i) => s + v * w[i], 0)));
  function examples(t) {
    let returns = new Set(
      rows.filter((o) => o.t > t && o.t <= t + h * day).map((o) => o.id),
    );
    return profiles(rows, t)
      .filter((c) => c.d <= 90)
      .map((c) => [features(c), Number(!returns.has(c.id))]);
  }
  let train = examples(end - 2 * h * day),
    test = examples(end - h * day);
  if (
    train.length < 50 ||
    test.length < 30 ||
    new Set(train.map((x) => x[1])).size < 2
  )
    return null;
  for (let k = 0; k < 150; k++) {
    let g = w.map(() => 0);
    for (let [x, y] of train) {
      let e = y - score(x);
      x.forEach((v, i) => (g[i] += v * e));
    }
    w = w.map((v, i) => v + 0.22 * (g[i] / train.length - 0.003 * v));
  }
  for (let c of people) if (c.d <= 90) c.risk = score(features(c));
  return {
    accuracy: sum(test, ([x, y]) => Number(score(x) >= 0.5 == y)) / test.length,
    base: Math.max(
      ...[0, 1].map((v) => test.filter((x) => x[1] === v).length / test.length),
    ),
    w,
    count: test.length,
  };
}
export function clean(records) {
  let seen = new Set(),
    orders = new Map(),
    invalid = 0,
    duplicates = 0;
  for (let [id, order, date, value, q, p] of records) {
    id = String(id ?? "").trim();
    order = String(order ?? "").trim();
    let t =
      date instanceof Date
        ? Date.parse(iso(date))
        : Date.parse(String(date).split(/[ T]/)[0]);
    value = value == null ? Number(q) * Number(p) : Number(value);
    if (
      !id ||
      !order ||
      /^C\d/.test(order) ||
      !Number.isFinite(t) ||
      !(value > 0 && Number.isFinite(value)) ||
      (!(date instanceof Date) && iso(t) !== String(date).split(/[ T]/)[0])
    ) {
      invalid++;
      continue;
    }
    let key = JSON.stringify([id, order, t]),
      line = JSON.stringify([key, value, q, p]);
    if (seen.has(line)) {
      duplicates++;
      continue;
    }
    seen.add(line);
    if (!orders.has(key)) orders.set(key, { id, order, t, value: 0 });
    orders.get(key).value += value;
  }
  return {
    rows: [...orders.values()].sort((a, b) => a.t - b.t),
    invalid,
    duplicates,
    count: records.length,
  };
}
