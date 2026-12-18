import React, { useState as state, useMemo } from "react";
import { createRoot } from "react-dom/client";
import { get, set, del } from "idb-keyval";
import {
  LayoutDashboard,
  ChartNoAxesCombined,
  Grid2x2,
  Users,
  ChartPie,
  UserMinus,
  Gem,
  Sparkles,
  Lightbulb,
  FileText,
  Database,
  Settings,
  PanelLeft,
  ChevronRight,
  Search,
  Moon,
  Sun,
  CalendarDays,
  ChevronDown,
  Download,
  ArrowUpRight,
  ArrowDownRight,
  ArrowRight,
  Upload,
  ShoppingBag,
  DollarSign,
  Repeat2,
  X,
  Target,
  BookOpen,
  Store,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import "@fontsource-variable/dm-sans";
import {
  demo,
  profiles,
  day,
  month,
  iso,
  sum,
  names,
  predict,
} from "./analytics";
import { Upload as Importer, csv, excel } from "./data";
import "./style.css";
const pages = [
  "Overview",
  "Revenue",
  "Cohort retention",
  "Segmentation",
  "Churn prediction",
  "Lifetime value",
  "Customers",
  "Recommendations",
  "Ask Lens",
  "Reports",
  "Data sources",
  "Settings",
  "Project guide",
];
const icons = [
  LayoutDashboard,
  ChartNoAxesCombined,
  Grid2x2,
  ChartPie,
  UserMinus,
  Gem,
  Users,
  Lightbulb,
  Sparkles,
  FileText,
  Database,
  Settings,
  BookOpen,
];
const colors = [
  "#365ffe",
  "#8863ef",
  "#10b7a0",
  "#f8ad42",
  "#fb7185",
  "#98aac6",
  "#34b5ea",
  "#d68ad9",
];
const actions = [
  "Offer early access to a new collection",
  "Reward repeat orders with loyalty points",
  "Encourage a third order with a bundle",
  "Send a first-order follow-up",
  "Test a limited win-back offer",
  "Test reactivation on a small sample",
  "Suggest complementary items",
  "Send a replenishment reminder",
];
const num = (x) => x.toLocaleString("en-US", { maximumFractionDigits: 0 }),
  pct = (x) => (100 * x).toFixed(1) + "%",
  shift = (t, i) =>
    Date.UTC(new Date(t).getUTCFullYear(), new Date(t).getUTCMonth() + i, 1),
  label = (t, y = false) =>
    new Date(t).toLocaleDateString("en-US", {
      month: "short",
      year: y ? "2-digit" : undefined,
      timeZone: "UTC",
    });
const sample = { rows: demo(), name: "Retail demo" };
function Panel({ title, right, children, style }) {
  return (
    <section style={style}>
      <header>
        <h2>{title}</h2>
        {right}
      </header>
      {children}
    </section>
  );
}
function App({ initial }) {
  let [search, F] = state("");
  let [db, D] = state(initial || sample),
    [page, P] = state(location.hash === "#guide" ? 12 : 0),
    [modal, M] = state(""),
    [dark, B] = state(localStorage.theme === "dark"),
    [collapsed, C] = state(false),
    [open, O] = state(false),
    [months, A] = state(12),
    [currency, U] = state(localStorage.currency || "$"),
    [query, Q] = state(""),
    [segment, S] = state(-1),
    [limit, L] = state(20),
    [h, H] = state(90),
    [question, J] = state(""),
    [answer, R] = state(""),
    [metric, T] = state("Revenue"),
    [group, G] = state(1),
    [subset, V] = state(null);
  const rows = db.rows,
    end = rows.at(-1).t,
    start = shift(end, 1 - months),
    money = (x) =>
      currency + x.toLocaleString("en-US", { maximumFractionDigits: 2 }),
    people = useMemo(() => profiles(rows, end), [db, h]),
    model = useMemo(() => predict(rows, end, h, people), [db, h]);
  const data = useMemo(() => {
    function stats(t, n) {
      let a = rows.filter((o) => o.t >= t && o.t < shift(t, n)),
        total = sum(a, (o) => o.value),
        customers = new Set(a.map((o) => o.id)).size;
      return [total, customers, a.length, total / (a.length || 1)];
    }
    let points = Array.from({ length: months / group }, (_, i) => {
      let t = shift(start, i * group);
      return {
        name: label(t),
        current: stats(t, group),
        previous: stats(shift(t, -months), group),
      };
    });
    return {
      points,
      now: stats(start, months),
      before: stats(shift(start, -months), months),
    };
  }, [db, months, group]);
  let { points, now, before } = data,
    segments = names.map((name, i) => ({
      name,
      i,
      customers: people.filter((c) => c.segment === i),
    })),
    titles = ["Revenue", "Customers", "Orders", "Average order value"],
    format = (v, i) => (i === 0 || i === 3 ? money(v) : num(v));
  function go(i, seg = -1, sub = null) {
    T("Revenue");
    P(i);
    M("");
    O(false);
    Q("");
    S(seg);
    V(sub);
    L(20);
    window.scrollTo(0, 0);
  }
  async function save(db) {
    try {
      if (db) await set("orders", db);
      else await del("orders");
      D(db || sample);
      J("");
      R("");
      go(0);
    } catch {
      M("Storage unavailable");
    }
  }
  let filtered = (subset || people)
    .filter(
      (c) =>
        (segment < 0 || segment === c.segment) &&
        c.id.toLowerCase().includes(query.toLowerCase()),
    )
    .sort((a, b) =>
      page === 4 ? (b.risk ?? -1) - (a.risk ?? -1) : b.total - a.total,
    );
  let exportRows = () =>
    filtered.map((c) => ({
      Customer: c.id,
      Segment: names[c.segment],
      Orders: c.n,
      Revenue: c.total,
      LastOrder: iso(c.last),
      InactiveDays: c.d,
      ["NoPurchaseRisk" + h + "Days"]: c.risk == null ? "" : pct(c.risk),
    }));
  let inactive = people.filter((c) => c.d > 90),
    repeat = people.filter((c) => c.n > 1),
    high = people.filter((c) => c.risk >= 0.7),
    total = sum(people, (c) => c.total);
  let insights = [
    [
      UserMinus,
      "Win back at-risk customers",
      num(segments[4].customers.length) +
        " customers last ordered 91–180 days ago.",
      4,
    ],
    [
      Gem,
      "Reward your champions",
      num(segments[0].customers.length) +
        " champions account for " +
        pct(sum(segments[0].customers, (c) => c.total) / total) +
        " of sales.",
      0,
    ],
    [
      Repeat2,
      "Drive a second order",
      num(segments[3].customers.length) + " new customers have ordered once.",
      3,
    ],
  ];
  let kpis = (
    <div className="kpis">
      {[DollarSign, Users, ShoppingBag, Target].map((Icon, i) => {
        let change = before[i] ? now[i] / before[i] - 1 : null,
          Trend = change < 0 ? ArrowDownRight : ArrowUpRight,
          color = [colors[0], colors[1], colors[2], "#f49630"][i];
        return (
          <section key={i}>
            <div className="line">
              <i style={{ color, background: color + "16" }}>
                <Icon />
              </i>
              {
                [
                  "Total revenue",
                  "Unique customers",
                  "Total orders",
                  "Avg. order value",
                ][i]
              }
            </div>
            <strong>{format(now[i], i)}</strong>
            <div
              className="spark"
              style={{
                display: format(now[i], i).length > 10 ? "none" : undefined,
              }}
            >
              <ResponsiveContainer width="100%" height={54}>
                <AreaChart data={points}>
                  <defs>
                    <linearGradient id={"g" + i} x2="0" y2="1">
                      <stop stopColor={color} stopOpacity=".25" />
                      <stop offset="1" stopColor={color} stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <YAxis hide domain={["dataMin", "dataMax"]} />
                  <Area
                    type="monotone"
                    dataKey={(x) => x.current[i]}
                    stroke={color}
                    strokeWidth={2}
                    fill={"url(#g" + i + ")"}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <small>
              {change == null ? (
                "No prior sales"
              ) : (
                <>
                  <b className={change < 0 ? "down" : "up"}>
                    <Trend size={14} />
                    {pct(Math.abs(change))}
                  </b>{" "}
                  vs prior period
                </>
              )}
            </small>
          </section>
        );
      })}
    </div>
  );
  let idx = titles.indexOf(metric);
  let chart = (
    <Panel
      title={metric + " trend"}
      right={
        <select
          aria-label="Interval"
          value={group}
          onChange={(e) => G(+e.target.value)}
        >
          <option value={1}>Monthly</option>
          <option value={3}>Quarterly</option>
        </select>
      }
    >
      <div className="legend">
        <span />
        Current period <span />
        Previous period
      </div>
      <ResponsiveContainer width="100%" height={240}>
        <AreaChart
          data={points.map((p) => ({
            name: p.name,
            Current: p.current[idx],
            Previous: p.previous[idx],
          }))}
          margin={{ top: 10, right: 14, left: -6 }}
        >
          <defs>
            <linearGradient id="area" x2="0" y2="1">
              <stop stopColor="#406bff" stopOpacity=".28" />
              <stop offset="1" stopColor="#406bff" stopOpacity=".015" />
            </linearGradient>
          </defs>
          <CartesianGrid
            vertical={false}
            strokeDasharray="4 4"
            stroke="var(--border)"
          />
          <XAxis dataKey="name" tickLine={false} axisLine={false} dy={9} />
          <YAxis
            width={62}
            axisLine={false}
            tickLine={false}
            tickFormatter={(x) =>
              (idx === 0 || idx === 3 ? currency : "") +
              (x >= 1000 ? +(x / 1000).toFixed(1) + "k" : x)
            }
          />
          <Tooltip
            contentStyle={{ background: "var(--card)", borderRadius: 10 }}
            formatter={(x) => format(x, idx)}
          />
          <Area
            dataKey="Previous"
            stroke="#aab7ce"
            strokeWidth={2}
            strokeDasharray="5 5"
            fill="none"
            type="monotone"
          />
          <Area
            dataKey="Current"
            stroke="#3364ff"
            strokeWidth={3}
            fill="url(#area)"
            type="monotone"
            activeDot={{ r: 5 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </Panel>
  );
  let groups = segments.map((s) => ({ ...s, value: s.customers.length }));
  let donut = (
    <Panel
      title="Customer segments"
      right={
        <button className="link" onClick={() => go(3)}>
          View all <ArrowRight />
        </button>
      }
    >
      <div className="donut">
        <div className="ring">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={groups.filter((g) => g.value)}
                dataKey="value"
                innerRadius="70%"
                outerRadius="99%"
                paddingAngle={2}
                stroke="none"
                startAngle={90}
                endAngle={-270}
                onClick={(g) => go(6, -1, g.customers)}
              >
                {groups
                  .filter((g) => g.value)
                  .map((g) => (
                    <Cell key={g.i} fill={colors[g.i]} />
                  ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div>
            <strong>{num(people.length)}</strong>
            <small>All time</small>
          </div>
        </div>
        <div>
          {groups.map((g) => (
            <button key={g.i} onClick={() => go(6, -1, g.customers)}>
              <em style={{ background: colors[g.i] }} />
              {g.name}
              <b>{pct(g.value / people.length)}</b>
            </button>
          ))}
        </div>
      </div>
    </Panel>
  );
  function retention() {
    const entries = people.filter((c) => c.first >= start);
    let trend = Array.from({ length: months }, (_, i) => {
      let eligible = entries.filter((c) => shift(c.first, i) <= end);
      let active = 0,
        sales = 0,
        firstSales = 0;
      for (let c of eligible) {
        let dates = month(shift(c.first, i)),
          first = month(c.first),
          found = false;
        for (let o of c.orders) {
          let period = month(o.t);
          if (period === first) firstSales += o.value;
          if (period === dates) {
            sales += o.value;
            found = true;
          }
        }
        if (found) active++;
      }
      return {
        name: "M" + i,
        Customers: eligible.length ? (active / eligible.length) * 100 : null,
        Revenue: firstSales ? (sales / firstSales) * 100 : null,
      };
    });
    return (
      <Panel title="Customer and revenue retention">
        <p>
          Across cohorts old enough to reach each month, compare returning
          customers and sales with their first month.
        </p>
        <div className="legend">
          <span />
          Customers <span />
          Revenue
        </div>
        <ResponsiveContainer height={225} width="100%">
          <AreaChart data={trend}>
            <XAxis dataKey="name" />
            <YAxis unit="%" />
            <Tooltip
              formatter={(v) => v.toFixed(1) + "%"}
              contentStyle={{ background: "var(--card)" }}
            />
            <Area
              dataKey="Customers"
              stroke="#315ff5"
              fill="#315ff51c"
              strokeWidth={3}
            />
            <Area
              dataKey="Revenue"
              stroke="#99aac5"
              strokeDasharray="5 5"
              strokeWidth={2}
              fill="none"
            />
          </AreaChart>
        </ResponsiveContainer>
      </Panel>
    );
  }
  function heat(n) {
    return (
      <Panel
        title="Cohort retention"
        right={
          page === 0 ? (
            <button className="link" onClick={() => go(2)}>
              View all <ArrowRight />
            </button>
          ) : null
        }
      >
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Cohort</th>
                <th>Size</th>
                {Array.from({ length: n }, (_, i) => (
                  <th key={i}>M{i}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: n }, (_, i) => {
                let t = shift(end, 1 - n + i),
                  a = people.filter((c) => month(c.first) === month(t));
                return (
                  <tr key={i}>
                    <td>{label(t, true)}</td>
                    <td>{a.length}</td>
                    {Array.from({ length: n - i }, (_, j) => {
                      let m = month(shift(t, j)),
                        b = a.filter((c) =>
                          c.orders.some((o) => month(o.t) === m),
                        ),
                        v = b.length / a.length;
                      return (
                        <td key={j}>
                          {a.length ? (
                            <button
                              className="heat"
                              style={{
                                background:
                                  "rgba(48,96,252," + (0.07 + 0.93 * v) + ")",
                                color: v > 0.51 ? "white" : "var(--ink)",
                              }}
                              onClick={() => go(6, -1, b)}
                            >
                              {Math.round(v * 100)}%
                            </button>
                          ) : (
                            "–"
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>
    );
  }
  let tips = (
    <Panel title="Key insights" right={<Sparkles color="#6c57ef" size={19} />}>
      {insights.map(([Icon, x, y, i]) => (
        <button className="tip" key={x} onClick={() => go(6, i)}>
          <i style={{ background: colors[i] + "18", color: colors[i] }}>
            <Icon />
          </i>
          <div>
            {x}
            <small>{y}</small>
          </div>
          <ChevronRight />
        </button>
      ))}
    </Panel>
  );
  let table = (
    <Panel
      title={num(filtered.length) + " customers"}
      right={
        <button disabled={!filtered.length} onClick={() => csv(exportRows())}>
          CSV <Download />
        </button>
      }
    >
      <div className="line">
        <input
          placeholder="Search customer ID"
          value={query}
          onChange={(e) => Q(e.target.value)}
        />
        <select value={segment} onChange={(e) => S(+e.target.value)}>
          <option value={-1}>All segments</option>
          {names.map((n, i) => (
            <option key={n} value={i}>
              {n}
            </option>
          ))}
        </select>
        {subset && <button onClick={() => go(6)}>Clear selection</button>}
      </div>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {[
                "Customer",
                "Segment",
                "Orders",
                "Sales",
                "Last order",
                page === 5 ? "Projected sales" : "Risk",
              ].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, limit).map((c) => (
              <tr key={c.id}>
                <td>
                  <button className="link" onClick={() => M(c)}>
                    {c.id}
                  </button>
                </td>
                <td>
                  <em style={{ background: colors[c.segment] }} />
                  {names[c.segment]}
                </td>
                <td>{c.n}</td>
                <td>{money(c.total)}</td>
                <td>{iso(c.last)}</td>
                <td>
                  {page === 5
                    ? money(project(c))
                    : c.d > 90
                      ? "Inactive"
                      : c.risk == null
                        ? "—"
                        : pct(c.risk)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {limit < filtered.length && (
        <button onClick={() => L(limit + 50)}>Show more</button>
      )}
    </Panel>
  );
  function project(c) {
    return (
      (sum(
        c.orders.filter((o) => o.t > end - 365 * day),
        (o) => o.value,
      ) *
        h) /
      365
    );
  }
  let horizon = (
    <select value={h} onChange={(e) => H(+e.target.value)}>
      {[30, 60, 90, 180, 365].map((v) => (
        <option value={v} key={v}>
          {v} days
        </option>
      ))}
    </select>
  );
  let overview = (
    <>
      {kpis}
      <div className="split">
        {chart}
        {donut}
        {heat(6)}
        {tips}
      </div>
    </>
  );
  let top = [...segments].sort(
    (a, b) =>
      sum(b.customers, (c) => c.total) - sum(a.customers, (c) => c.total),
  )[0];
  let replies = {
    "Which segment generates the most revenue?":
      top.name +
      " generated " +
      money(sum(top.customers, (c) => c.total)) +
      " across the dataset.",
    "How many customers have churned?":
      pct(inactive.length / people.length) +
      " (" +
      num(inactive.length) +
      ") went over 90 days without an order.",
    "How can we improve retention?":
      insights[2][2] +
      " " +
      actions[3] +
      ". Compare second-order rates against a control group.",
    "How many customers are at high risk?": model
      ? num(high.length) +
        " active customers have at least 70% estimated risk of no purchase within " +
        h +
        " days."
      : "Insufficient history for this horizon.",
  };
  function ask(q) {
    J(q);
    let i = [
      /segment|revenue|sales/i,
      /churn|inactive/i,
      /retention|repeat|improve/i,
      /risk|predict/i,
    ].findIndex((r) => r.test(q));
    R(Object.values(replies)[i] || "Choose a supported question below.");
  }
  let sources = (
    <Panel
      title={db.name}
      right={
        <button className="primary" onClick={() => M("Import data")}>
          <Upload /> Import data
        </button>
      }
    >
      <p>
        {db === sample
          ? "Synthetic retail orders generated from a fixed seed."
          : "Saved locally in this browser."}{" "}
        {iso(rows[0].t)} – {iso(end)}
      </p>
      <h3>
        {num(rows.length)} orders · {num(people.length)} customers
      </h3>
      <p>
        Valid unique line rate{" "}
        {pct(db.count ? 1 - (db.invalid + db.duplicates) / db.count : 1)} ·{" "}
        {db.invalid || 0} invalid · {db.duplicates || 0} duplicates
      </p>
      <div className="line">
        <button
          onClick={() =>
            csv(
              rows.map((o) => ({
                CustomerID: o.id,
                OrderID: o.order,
                Date: iso(o.t),
                Revenue: o.value,
              })),
            )
          }
        >
          Download orders
        </button>
        {db !== sample && (
          <button
            onClick={() =>
              confirm("Delete local data and return to demo?") && save(null)
            }
          >
            Delete local data
          </button>
        )}
      </div>
    </Panel>
  );
  function downloadChart() {
    let svg = document.querySelector(".legend + div svg");
    if (!svg) return;
    let copy = svg.cloneNode(true);
    copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    copy.setAttribute(
      "style",
      "background:white;color:#243654;--border:#dbe2ef",
    );
    copy
      .querySelectorAll("text")
      .forEach((x) => x.setAttribute("fill", "#445"));
    let a = document.createElement("a");
    a.href =
      "data:image/svg+xml;charset=utf-8," + encodeURIComponent(copy.outerHTML);
    a.download = metric + ".svg";
    a.click();
  }
  let content = () => {
    switch (page) {
      case 0:
        return overview;
      case 1:
        return (
          <>
            {kpis}
            <select value={metric} onChange={(e) => T(e.target.value)}>
              {titles.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            {chart}
            <Panel title="Period breakdown">
              {points.map((p) => (
                <label key={p.name}>
                  {p.name}
                  <b>{format(p.current[idx], idx)}</b>
                </label>
              ))}
            </Panel>
          </>
        );
      case 2:
        return (
          <>
            <Panel title="Monthly purchase retention">
              <p>
                Each row groups customers by first observed order. M0 is the
                first month. Select a cell to see who purchased in that month.
                Blank cells have no follow-up yet.
              </p>
            </Panel>
            {heat(months)}
            {retention()}
          </>
        );
      case 3:
      case 7:
        return (
          <>
            {page === 3 && donut}
            <Panel title="Customer groups">
              {segments.map((s) => (
                <button className="tip" key={s.i} onClick={() => go(6, s.i)}>
                  <em style={{ background: colors[s.i] }} />
                  <div>
                    {s.name} · {num(s.customers.length)}
                    <small>{actions[s.i]}</small>
                  </div>
                  {money(sum(s.customers, (c) => c.total))}
                  <ChevronRight />
                </button>
              ))}
            </Panel>
          </>
        );
      case 4:
        return (
          <>
            <Panel title="Probability of no repeat purchase" right={horizon}>
              <h3>
                {pct(inactive.length / people.length)} inactive for over 90 days
              </h3>
              <p>{replies["How many customers are at high risk?"]}</p>
              {model && (
                <>
                  <p>
                    Logistic regression · {model.count} validation customers ·{" "}
                    {pct(model.accuracy)} accuracy at 50% cutoff · majority
                    baseline {pct(model.base)}
                  </p>
                  <details>
                    <summary>Model details</summary>
                    <p>
                      Trained at {iso(end - 2 * h * day)}, evaluated at{" "}
                      {iso(end - h * day)} using the next {h} days as outcomes.
                      Only customers active in the preceding 90 days are
                      eligible. Positive coefficients increase estimated risk.
                    </p>
                    {model.w.map((v, i) => (
                      <label key={i}>
                        {
                          [
                            "Intercept",
                            "Recency / horizon",
                            "Log orders",
                            "Log(1 + average spend) / 5",
                            "Tenure in years",
                          ][i]
                        }
                        <b>{v.toFixed(3)}</b>
                      </label>
                    ))}
                  </details>
                </>
              )}
            </Panel>
            {table}
          </>
        );
      case 5:
        return (
          <>
            <Panel title="Lifetime sales per customer" right={horizon}>
              <strong>{money(total / people.length)}</strong>
              <p>
                Top 20% contribute{" "}
                {pct(
                  sum(
                    filtered.slice(0, Math.ceil(filtered.length * 0.2)),
                    (c) => c.total,
                  ) / (sum(filtered, (c) => c.total) || 1),
                )}{" "}
                of filtered revenue. Projected sales scale each shopper’s last
                365 days of spending to the selected horizon. Short histories
                may understate future spend.
              </p>
            </Panel>
            {table}
          </>
        );
      case 6:
        return table;
      case 8:
        return (
          <Panel title="Ask about the full dataset">
            <p>Local keyword assistant · Select a topic or enter a question.</p>
            <form
              className="line"
              onSubmit={(e) => {
                e.preventDefault();
                ask(question);
              }}
            >
              <input
                value={question}
                onChange={(e) => J(e.target.value)}
                placeholder="Ask about churn, risk, retention or revenue"
              />
              <button className="primary">Ask Lens</button>
            </form>
            <h3>{answer}</h3>
            {Object.keys(replies).map((x) => (
              <button className="tip" key={x} onClick={() => ask(x)}>
                {x}
              </button>
            ))}
          </Panel>
        );
      case 9:
        return (
          <>
            <Panel
              title="Executive summary"
              right={
                <button onClick={() => window.print()}>Print / PDF</button>
              }
            >
              <p>
                {db.name} · {label(start, true)} – {iso(end)} · {money(now[0])}{" "}
                sales from {num(now[2])} orders.
              </p>
              <p>
                Across all history, {pct(repeat.length / people.length)}{" "}
                purchased more than once.{" "}
                {replies["Which segment generates the most revenue?"]}
              </p>
            </Panel>
            {overview}
          </>
        );
      case 10:
        return sources;
      case 11:
        return (
          <Panel title="Display preferences">
            <label>
              Currency symbol (no conversion)
              <select
                value={currency}
                onChange={(e) => U((localStorage.currency = e.target.value))}
              >
                {["$", "£", "€", "₹", "¥"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <label>
              Appearance
              <button onClick={theme}>
                {dark ? "Switch to light" : "Switch to dark"}
              </button>
            </label>
          </Panel>
        );
      default:
        return (
          <>
            <section className="intro">
              <h4>CustomerLens / Interactive demo</h4>
              <h1>Which shoppers come back?</h1>
              <p>
                Follow a first order through to a repeat purchase. Compare
                customer groups, inspect churn estimates and build a list for
                your next campaign.
              </p>
              <button onClick={() => go(0)}>
                Explore dashboard <ArrowRight />
              </button>
            </section>
            <Panel title="CustomerLens · Retail intelligence">
              <p>
                Explore synthetic purchases or import your own orders from Data
                sources. Click a segment or a cohort cell, then select a
                customer ID to inspect their orders.
              </p>
              <h3>Reading the dashboard</h3>
              <p>
                KPIs and trends compare the selected calendar months with the
                preceding equal period. The last month may be incomplete.
                Segments, insights and profiles use all orders through{" "}
                {iso(end)}. Cohort previews show the latest six months.
              </p>
              <p>
                RFM groups use days since purchase, order count and spend. After
                180 days customers are lost, after 90 at risk, after 60 in need
                of attention. Recent buyers with five orders and 350 in sales
                are champions, three or more loyal, two potential loyalists.
                Single orders are new within 30 days and otherwise promising.
              </p>
              <p>
                Projections are exploratory. Files remain on this device. Remove
                an import from Data sources before leaving a shared computer.
              </p>
              <button onClick={() => go(10)}>Explore data</button>
            </Panel>
          </>
        );
    }
  };
  function theme() {
    localStorage.theme = dark ? "light" : "dark";
    B(!dark);
  }
  function nav(i) {
    let Icon = icons[i];
    return (
      <button
        key={i}
        className={page === i ? "active" : ""}
        onClick={() => go(i)}
      >
        <Icon />
        {pages[i]}
      </button>
    );
  }
  React.useEffect(() => {
    function key(e) {
      if (e.key === "Escape") {
        M("");
        O(false);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        M("Search");
        F("");
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return (
    <div
      className={
        (dark ? "dark " : "") +
        (collapsed ? "hide " : "") +
        (open ? "open " : "") +
        "app"
      }
    >
      {open && <div className="shade" onClick={() => O(false)} />}
      <aside>
        <div className="brand">
          <div className="logo">
            <div />
          </div>
          CustomerLens
        </div>
        <button className="workspace" onClick={() => go(10)}>
          <i>
            <Store />
          </i>
          <div>
            {db.name}
            <small>{db === sample ? "Sample dataset" : "Local dataset"}</small>
          </div>
          <ChevronDown />
        </button>
        {[
          ["Analytics", [0, 1, 2, 3, 4, 5]],
          ["Workspace", [6, 7, 8, 9]],
        ].map(([name, list]) => (
          <div key={name}>
            <h4>{name}</h4>
            {list.map(nav)}
          </div>
        ))}
        <div className="foot">{[10, 11, 12].map(nav)}</div>
      </aside>
      <main>
        <div className="bar">
          <button
            aria-label="Toggle navigation"
            onClick={() => (innerWidth <= 960 ? O(!open) : C(!collapsed))}
          >
            <PanelLeft />
          </button>
          <span>Workspace</span>
          <ChevronRight size={15} />
          {pages[page]}
          <button
            className="search"
            onClick={() => {
              M("Search");
              F("");
            }}
          >
            <Search />
            <span>Search...</span>
            <kbd>⌘ K</kbd>
          </button>
          <button aria-label="Change theme" onClick={theme}>
            {dark ? <Sun /> : <Moon />}
          </button>
          <button className="avatar" onClick={() => go(11)}>
            CL
          </button>
        </div>
        <article>
          <div className="heading">
            <div>
              <h1>{pages[page]}</h1>
              <p>
                {page === 0
                  ? "Monitor your revenue, customers and retention."
                  : db.name + " · Through " + iso(end)}
              </p>
            </div>
            <div className="line">
              {[0, 1, 2, 9].includes(page) && (
                <div className="date">
                  <CalendarDays />
                  <select
                    aria-label="Period"
                    value={months}
                    onChange={(e) => A(+e.target.value)}
                  >
                    {[3, 6, 12].map((n) => (
                      <option key={n} value={n}>
                        Last {n} months
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <button className="primary" onClick={() => M("Export report")}>
                <Download />
                Export
              </button>
            </div>
          </div>
          {content()}
        </article>
      </main>
      {modal && (
        <div
          className="overlay"
          role="dialog"
          aria-modal="true"
          onMouseDown={(e) => e.target === e.currentTarget && M("")}
        >
          <Panel
            title={modal.id || modal}
            right={
              <button aria-label="Close" onClick={() => M("")}>
                <X />
              </button>
            }
          >
            {modal === "Import data" ? (
              <Importer save={save} />
            ) : modal === "Search" ? (
              <>
                <input
                  autoFocus
                  placeholder="Find a page or customer ID"
                  value={search}
                  onChange={(e) => F(e.target.value)}
                />
                {pages.map(
                  (p, i) =>
                    p.toLowerCase().includes(search.toLowerCase()) && nav(i),
                )}
                {search &&
                  people
                    .filter((c) =>
                      c.id.toLowerCase().includes(search.toLowerCase()),
                    )
                    .slice(0, 8)
                    .map((c) => (
                      <button key={c.id} onClick={() => M(c)}>
                        {c.id}
                      </button>
                    ))}
              </>
            ) : modal === "Export report" ? (
              <>
                <button
                  onClick={() => {
                    M("");
                    setTimeout(() => window.print(), 200);
                  }}
                >
                  Print current view / Save PDF
                </button>
                <button
                  onClick={() =>
                    csv(
                      points.map((p) => ({
                        Period: p.name,
                        ...Object.fromEntries(
                          titles.map((x, i) => [x, p.current[i]]),
                        ),
                      })),
                    )
                  }
                >
                  Period metrics · CSV
                </button>
                {[0, 1, 9].includes(page) && (
                  <button onClick={downloadChart}>Trend chart · SVG</button>
                )}
                <button
                  disabled={!filtered.length}
                  onClick={() => csv(exportRows())}
                >
                  Customer selection · CSV
                </button>
                <button
                  disabled={!filtered.length}
                  onClick={() =>
                    excel(exportRows()).catch(() => M("Storage unavailable"))
                  }
                >
                  Customer selection · Excel
                </button>
              </>
            ) : modal.id ? (
              <>
                <h3>
                  {names[modal.segment]} · {money(modal.total)} lifetime sales
                </h3>
                <p>
                  {modal.n} orders · {money(modal.total / modal.n)} average ·{" "}
                  {modal.d} days since last purchase
                </p>
                <p>{actions[modal.segment]}</p>
                {modal.orders
                  .slice()
                  .reverse()
                  .map((o) => (
                    <label key={o.order + o.t}>
                      {iso(o.t)} · {o.order}
                      <b>{money(o.value)}</b>
                    </label>
                  ))}
              </>
            ) : (
              "Check local browser storage permissions."
            )}
          </Panel>
        </div>
      )}
    </div>
  );
}
get("orders")
  .catch(() => null)
  .then((initial) =>
    createRoot(document.getElementById("root")).render(
      <App initial={initial} />,
    ),
  );
