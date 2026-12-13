import { weights } from "./weights.js";

export function reference(signals) {
  return (
    Object.entries(weights).reduce(
      (total, [key, w]) => total + w * (signals[key] ?? 0.5),
      0,
    ) * 100
  );
}
const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length;
const groupKeys = ["style", "champion", "rune", "source"];
function features(row, source) {
  return [
    ...groupKeys
      .filter((k) => source || k !== "source")
      .map((k) => k + "=" + row[k]),
    ...row.items.map((id) => "item=" + id),
    "position=" + row.position,
  ];
}
function preference(history, source) {
  const groups = new Map();
  const families = Map.groupBy(history, (r) => r.family);
  const examples = [...families.values()].map((group) => ({
    ...group[0],
    target: mean(group.map((r) => r.interest / 5)),
  }));
  const prior = examples.length ? mean(examples.map((r) => r.target)) : 0.5;
  for (const row of examples) {
    for (const key of features(row, source)) {
      const stat = groups.get(key) ?? { sum: 0, n: 0 };
      stat.sum += row.target;
      stat.n++;
      groups.set(key, stat);
    }
  }
  return (row) => {
    const effects = features(row, source).map((key) => {
      const { sum, n } = groups.get(key) ?? { sum: 0, n: 0 };
      return {
        key,
        n,
        delta: (sum - n * prior) / (n + 8),
        avg: n ? sum / n : prior,
      };
    });
    const known = effects.filter((e) => e.n);
    const weight = known.reduce((s, e) => s + Math.log1p(e.n), 0);
    const affinity = weight
      ? known.reduce((s, e) => s + Math.log1p(e.n) * e.avg, 0) / weight
      : prior;
    const mechanic = effects.filter((e) => !e.key.startsWith("champion="));
    const correction = mean(mechanic.map((e) => e.delta));
    const reason = mechanic
      .filter((e) => e.n)
      .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
      .slice(0, 2);
    return {
      prior,
      affinity,
      concept: prior + effects[0].delta,
      mechanical: prior + correction,
      reason,
      n: effects[0].n,
    };
  };
}
function similarity(a, b) {
  return (
    ["style", "champion", "rune"].filter((k) => a[k] != null && a[k] === b[k])
      .length / 3
  );
}
function percentile(rows, key) {
  const sorted = rows
    .map((r) => r[key])
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  const ranks = new Map();
  for (let i = 0; i < sorted.length;) {
    let j = i + 1;
    while (sorted[j] === sorted[i]) j++;
    ranks.set(sorted[i], (i + j - 1) / 2 / Math.max(1, sorted.length - 1));
    i = j;
  }
  for (const row of rows)
    row[key] = sorted.length < 2 ? 0.5 : (ranks.get(row[key]) ?? 0.5);
}
export function experiment(rows, history, options = {}) {
  const {
    model = "mechanical",
    source = model === "feed",
    win = true,
    rare = true,
    limit = 10,
  } = options;
  const predict = preference(history, source);
  const seen = new Set(history.map((r) => r.family));
  const pool = rows
    .filter((r) => !seen.has(r.family))
    .map((row) => {
      const profile = predict(row);
      const games = row.sample.games;
      const victory =
        win && games && row.wr != null
          ? (games * row.wr + 10) / (games + 20)
          : null;
      const rarity = rare && row.pick > 0 ? -Math.log10(row.pick) : null;
      const novelty = Number(!history.some((h) => h.champion === row.champion));
      const exploration = Math.sqrt(
        Math.log(history.length + 2) / (profile.n + 1),
      );
      return {
        ...row,
        ...profile,
        victory,
        rarity,
        novelty,
        exploration,
        complete: Number(row.ready),
      };
    });
  if (model === "feed")
    for (const key of [
      "affinity",
      "victory",
      "rarity",
      "novelty",
      "exploration",
      "complete",
    ])
      percentile(pool, key);
  const selected = [];
  const used = new Set();
  while (selected.length < limit) {
    let best;
    for (const row of pool) {
      if (used.has(row.family)) continue;
      const diversity =
        1 - Math.max(0, ...selected.map((item) => similarity(item, row)));
      const fatigue = selected.reduceRight(
        (s, item, i) =>
          s +
          0.025 *
            Number(item.champion === row.champion) *
            2 ** ((i - selected.length + 1) / 20),
        0,
      );
      const feed =
        0.38 * row.affinity +
        0.22 * row.rarity +
        0.12 * row.novelty +
        0.1 * diversity +
        0.08 * row.exploration +
        0.05 * row.complete +
        0.05 * row.victory -
        fatigue -
        (row.category === "meta" ? 0.1 : 0);
      const value =
        model === "feed"
          ? feed
          : row.mechanical + (options.diverse ? 0.04 * diversity : 0);
      if (
        !best ||
        value > best.value ||
        (value === best.value && row.id < best.id)
      )
        best = { ...row, value, diversity, fatigue };
    }
    if (!best) break;
    used.add(best.family);
    const factors = best.reason.map(
      (e) => e.key + " " + (e.delta >= 0 ? "+" : "") + e.delta.toFixed(3),
    );
    selected.push({
      ...best,
      adjustments: best.reason,
      reason:
        (model === "feed" ? "Feed experimental" : "Afinidade mecânica") +
        " · " +
        (factors.join(" · ") || "sem histórico comparável"),
    });
  }
  return selected;
}
