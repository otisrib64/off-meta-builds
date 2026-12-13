import { readFileSync } from "node:fs";
import { join } from "node:path";
import { experiment, reference } from "../experiment.js";
import { describe, wilson } from "../engine.js";
import assert from "node:assert/strict";
const directory = process.argv[2];
const read = (file) => JSON.parse(readFileSync(file));
const index = read("data/index.json");
const catalog = read(join(directory, "catalogo.json"));
const data = read(join(directory, "ratings-export-2026-12-12.json"));
const events = data.events.toSorted((a, b) =>
  a.createdAt.localeCompare(b.createdAt),
);
const builds = new Map();
for (const { key } of index.champions) {
  const page = read("data/champions/" + key + ".json");
  for (const c of [...page.combos, { builds: page.creatorBuilds }]) {
    const meta = c.builds.filter((b) => b.category === "meta");
    for (const b of c.builds) builds.set(b.id, describe(b, meta, index));
  }
}
function reconstruct(cut) {
  const current = new Map();
  for (const event of events.slice(0, cut)) {
    if (event.type === "remove") {
      current.delete(event.buildId);
      continue;
    }
    assert(
      Number.isInteger(event.stars) && event.stars >= 0 && event.stars <= 5,
    );
    const row = builds.get(event.buildId);
    assert(row);
    current.set(event.buildId, { ...row, interest: event.stars });
  }
  return [...current.values()];
}
const first = [...new Map(events.map((e) => [e.buildId, true])).keys()];
const boundary = (i) =>
  i === first.length
    ? events.length
    : events.findIndex((e) => e.buildId === first[i]);
const final = reconstruct(events.length);
const count = (rows) => [
  rows.length,
  new Set(rows.map((r) => r.champion)).size,
  rows.filter((r) => r.interest === 5).length,
];
assert.deepEqual(count(final), [371, 60, 206]);
assert.equal(events.length, 384);
assert.equal(new Set(events.map((e) => e.eventId)).size, 384);
console.log(
  "current/champions/max",
  count(final),
  "events",
  events.length,
  "items",
  Object.keys(catalog.items).length,
);
console.log(
  "missing",
  Object.fromEntries(
    ["B", "R", "L", "C", "P", "E"].map((k) => [
      k,
      final.filter((r) => r.signals[k] == null).length,
    ]),
  ),
);
console.log(
  "Wilson / Jeffreys",
  [1, 2].map((n) => [wilson(n, n), (n + 0.5) / (n + 1)]),
);
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const dcg = (rows, k) =>
  rows
    .slice(0, k)
    .reduce((s, r, i) => s + (2 ** r.interest - 1) / Math.log2(i + 2), 0);
function metrics(rows) {
  const ideal = rows.toSorted((a, b) => b.interest - a.interest);
  const top = rows.slice(0, 10);
  return [
    ...[10, 20].map((k) => dcg(rows, k) / dcg(ideal, k)),
    ...[5, 4].map((t) => mean(top.map((r) => Number(r.interest >= t)))),
    new Set(top.map((r) => r.family)).size /
      new Set(rows.map((r) => r.family)).size,
    new Set(top.map((r) => r.style)).size / 10,
  ];
}
function compare(start, end) {
  const history = reconstruct(boundary(start));
  const seen = new Set(history.map((r) => r.family));
  const judged = reconstruct(boundary(end)).filter((r) =>
    first.slice(start, end).includes(r.id),
  );
  const eligible = judged.filter((r) => !seen.has(r.family));
  const rows = [...Map.groupBy(eligible, (r) => r.family).values()].map(
    (group) => group[0],
  );
  const candidates = rows.map(({ interest, ...r }) => r);
  const labels = new Map(rows.map((r) => [r.id, r.interest]));
  const ordered = (options) =>
    experiment(candidates, history, { ...options, limit: rows.length }).map(
      (r) => ({ ...r, interest: labels.get(r.id) }),
    );
  const mechanical = ordered({});
  const tie = (id) =>
    Array.from(id).reduce(
      (h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619),
      2166136261,
    ) >>> 0;
  const sort = (fn) =>
    mechanical.toSorted((a, b) => fn(b) - fn(a) || tie(a.id) - tie(b.id));
  const models = {
    global: sort((r) => r.prior),
    concept: sort((r) => r.concept),
    raw: sort((r) => reference(r.signals)),
    current: mechanical.toSorted(
      (a, b) =>
        Math.max(0, b.base - b.sample.penalty) -
          Math.max(0, a.base - a.sample.penalty) ||
        a.id.localeCompare(b.id, "en"),
    ),
    mechanical,
    diverse: ordered({ diverse: true }),
    source: ordered({ source: true }),
    feed: ordered({ model: "feed", source: true }),
    noSource: ordered({ model: "feed", source: false }),
    noWin: ordered({ model: "feed", source: true, win: false }),
    noRare: ordered({ model: "feed", source: true, rare: false }),
  };
  console.log(
    "split",
    start,
    end,
    "judged",
    count(judged),
    "prior families excluded",
    judged.length - eligible.length,
    "duplicates",
    eligible.length - rows.length,
    "ready",
    rows.filter((r) => r.ready && r.signals.B > 0).length,
  );
  return models;
}
function evaluate(name, rows) {
  if (name !== "global") return metrics(rows);
  let state = 4711;
  const trials = Array.from({ length: 500 }, () => {
    const copy = rows.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      state = (state * 16807) % 2147483647;
      const j = Math.floor((state / 2147483647) * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return metrics(copy);
  });
  return trials[0].map((_, i) => mean(trials.map((t) => t[i])));
}
const rounded = (values) => values.map((n) => +n.toFixed(3));
const folds = [
  [96, 146],
  [146, 196],
  [196, 246],
  [246, 296],
].map((pair) => compare(...pair));
for (const name of Object.keys(folds[0])) {
  const results = folds.map((f) => evaluate(name, f[name]));
  console.log(
    "dev",
    name,
    rounded(results[0].map((_, i) => mean(results.map((m) => m[i])))).join(" "),
  );
}
// R, P and E have no measured variation in the historical sample.
const reweights = [
  { B: 0.345, L: 0.195, C: 0.05 },
  { B: 0.445, L: 0.095, C: 0.05 },
  { B: 0.395, L: 0.17, C: 0.025 },
  { B: 0.42, L: 0.145, C: 0.025 },
];
function rerank(rows, weights) {
  const score = row => Math.max(0, 0.205 + Object.entries(weights)
    .reduce((sum, [key, weight]) => sum + weight * (row.signals[key] ?? 0.5), 0)
    - row.sample.penalty);
  return rows.toSorted((a,b) => score(b)-score(a) || a.id.localeCompare(b.id,"en"));
}
const weighted = reweights.map(weights => ({
  weights,
  development: mean(folds.map(fold => metrics(rerank(fold.current,weights))[0])),
})).sort((a,b) => b.development-a.development);
console.log("weight candidates", weighted);
if (!process.argv.includes("--test")) process.exit(0);
const test = compare(296, 371);
console.log("selected weights held out", rounded(metrics(rerank(test.current, weighted[0].weights))));

const published = test.current.filter(
  (r) => r.ready && r.signals.B > 0 && r.category === "offmeta",
);
console.log(
  "production eligible",
  published.length,
  "max raw error",
  Math.max(
    ...test.raw.map((r) => Math.abs(reference(r.signals) - 100 * r.base)),
  ),
);
console.log("test >=4", test.current.filter((r) => r.interest >= 4).length);

for (const [name, rows] of Object.entries(test))
  console.log("test", name, rounded(evaluate(name, rows)).join(" "));
let seed = 76543;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const name of ["mechanical", "feed"]) {
  const deltas = Array.from({ length: 1000 }, () => {
    const sample = test.current.map(
      () => test.current[Math.floor(random() * test.current.length)].family,
    );
    const freq = Map.groupBy(sample, (x) => x);
    const resample = (rows) =>
      rows.flatMap((r) => (freq.get(r.family) || []).map(() => r));
    return (
      metrics(resample(test[name]))[0] - metrics(resample(test.current))[0]
    );
  }).sort((a, b) => a - b);
  console.log("paired bootstrap", name, rounded([deltas[24], deltas[974]]));
}
const moves = test.mechanical
  .map((r, i) => ({
    style: r.style,
    delta: test.current.findIndex((a) => a.id === r.id) - i,
    reason: r.reason,
  }))
  .sort((a, b) => b.delta - a.delta);
console.log(moves[0], moves.at(-1));
