import { experiment } from "./experiment.js";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { z } from "zod";
import { describe, rank } from "./engine.js";
const read = (file) =>
  JSON.parse(
    readFileSync(new URL("./data/" + file + ".json", import.meta.url)),
  );
export const index = read("index");
const root = process.env.OFF_META_DIR || join(homedir(), ".off-meta");
mkdirSync(root, { recursive: true, mode: 0o700 });
const db = new DatabaseSync(join(root, "profile.sqlite"));
db.exec(`PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY,build TEXT,revision INT,payload TEXT,snapshot TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP, UNIQUE(build,revision));
CREATE TABLE IF NOT EXISTS inbox(id TEXT PRIMARY KEY,kind TEXT,payload TEXT);
CREATE TABLE IF NOT EXISTS impressions(payload TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP);`);
const builds = new Map(),
  rows = [],
  refs = new Map();
for (const { key } of index.champions) {
  const data = read("champions/" + key);
  for (const combo of [...data.combos, { builds: data.creatorBuilds }]) {
    const meta = combo.builds.filter((b) => b.category === "meta");
    for (const b of combo.builds) {
      const row = describe(b, meta, index);
      builds.set(row.build_version_id, { b, row });
      builds.set(b.id, { b, row });
      refs.set(b.id, meta);
      rows.push(row);
    }
  }
}
const id = z.string().min(1).max(300);
const target = { build_version_id: id };
const action = {
  ...target,
  event_id: id,
  expected_revision: z.number().int().nonnegative(),
};
const query = {
  champion: id.optional(),
  position: z.enum(["top", "jungle", "mid", "adc", "support"]).optional(),
  style: id.optional(),
  patch: id.optional(),
  early: z.boolean().optional(),
  strange: z.boolean().optional(),
  loved: z.boolean().optional(),
  objective: z.boolean().optional(),
  seed: id.default("1"),
  limit: z.number().int().min(1).max(50).default(10),
  offset: z.number().int().nonnegative().default(0),
};
export const schemas = {
  search_builds: {
    ...query,
    creator: z.enum(["mylon", "vinylol"]).optional(),
    ready: z.boolean().optional(),
  },
  recommend_builds: {
    ...query,
    model: z
      .enum(["current", "feed", "mechanical", "feedNoPick"])
      .default("current"),
  },
  set_interest: { ...action, interest: z.number().int().min(0).max(5) },
  remove_interest: action,
  list_interests: {},
  get_build: target,
  compare_meta: target,
  explain_score: target,
  list_ratings: {},
  get_coverage: {},
  set_rating: {
    ...action,
    half_stars: z.number().int().min(1).max(10),
    tags: z.array(id).max(10).optional(),
    victory: z.boolean().optional(),
  },
  remove_rating: action,
  submit_candidate: {
    event_id: id,
    url: z.url().startsWith("https://"),
    proposal: id,
  },
  attach_evidence: {
    event_id: id,
    ...target,
    url: z.url().startsWith("https://"),
    excerpt: id,
    patch: id.optional(),
  },
  request_refresh: { event_id: id, reason: id },
};
function lookup(key) {
  const entry = builds.get(key);
  if (!entry) throw Error("Versão desconhecida");
  return entry;
}
export function ratings(interest = false) {
  return db
    .prepare(
      "SELECT snapshot FROM events WHERE rowid IN (SELECT max(rowid) FROM events GROUP BY build)",
    )
    .all()
    .map((r) => JSON.parse(r.snapshot))
    .filter((r) => Object.hasOwn(r, "interest") === interest);
}
function vote(args, row, interest = false) {
  const storageKey = (interest ? "interest:" : "") + row.build_version_id;
  const payload = JSON.stringify(
    interest ? { ...args, interest: args.interest ?? null } : args,
  );
  db.exec("BEGIN IMMEDIATE");
  try {
    const prior = db
      .prepare("SELECT * FROM events WHERE id=?")
      .get(args.event_id);
    if (prior && prior.payload !== payload) throw Error("Conflito de evento");
    const revision =
      db
        .prepare("SELECT max(revision) AS rev FROM events WHERE build=?")
        .get(storageKey).rev ?? 0;
    if (!prior && args.expected_revision !== revision)
      throw Error("Conflito de revisão. Releia as notas.");
    const snapshot = {
      ...row,
      ...args,
      build_version_id: row.build_version_id,
      revision: revision + 1,
      ...(interest
        ? { interest: args.interest ?? null }
        : { half_stars: args.half_stars ?? null }),
    };
    if (!prior)
      db.prepare(
        "INSERT INTO events(id,build,revision,payload,snapshot) VALUES(?,?,?,?,?)",
      ).run(
        args.event_id,
        storageKey,
        revision + 1,
        payload,
        JSON.stringify(snapshot),
      );
    db.exec("COMMIT");
    return prior ? JSON.parse(prior.snapshot) : snapshot;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
function matches(r, q) {
  return (
    (!q.champion || r.champion.toLowerCase() === q.champion.toLowerCase()) &&
    (!q.position || q.position === r.position) &&
    (!q.style || q.style === r.style) &&
    (!q.patch || q.patch === index.meta.patch) &&
    (!q.early || r.early) &&
    (q.ready == null || r.ready === q.ready) &&
    (!q.creator || lookup(r.id).b.layer === q.creator)
  );
}
export function invoke(name, input) {
  if (!Object.hasOwn(schemas, name)) throw Error("Ferramenta desconhecida");
  const q = z.strictObject(schemas[name]).parse(input);
  const entry = q.build_version_id ? lookup(q.build_version_id) : null;
  if (name === "get_coverage") return index.coverage;
  if (name === "list_interests") return { ratings: ratings(true) };
  if (name === "set_interest" || name === "remove_interest")
    return vote(q, entry.row, true);
  if (name === "list_ratings") return { ratings: ratings() };
  if (name === "get_build") {
    const { b } = entry;
    const source = {
      url: b.sourceUrl ?? null,
      excerpt: b.evidence ?? null,
      date: b.dateText || index.meta.collectedAt,
      patch: index.meta.patch,
      region: b.sourceLabel?.includes("globais") ? "global" : null,
      queue: null,
      elo: null,
      denominator: b.play ?? null,
      method: b.layer,
      coverage: b.requiredTrio,
      confidence: b.visualReading ?? null,
    };
    return { ...entry, source, patch: index.meta.patch };
  }
  if (name === "compare_meta")
    return { candidate: entry.b, meta: refs.get(entry.b.id) };
  if (name === "explain_score") return entry.row;
  if (name === "set_rating" || name === "remove_rating")
    return vote(q, entry.row);
  if (name === "search_builds")
    return {
      results: rows
        .filter((r) => matches(r, q))
        .slice(q.offset, q.offset + q.limit),
    };
  if (name === "recommend_builds") {
    const history = ratings(true).filter((r) => r.interest != null);
    const results =
      q.model !== "current" && !q.objective
        ? experiment(
            rows.filter(
              (r) => matches(r, q) && r.position && r.category === "offmeta",
            ),
            history,
            q.model === "feedNoPick" ? { ...q, model: "feed", rare: false } : q,
          )
        : rank(
            rows.filter(
              (r) => matches(r, q) && lookup(r.id).b.category === "offmeta",
            ),
            ratings(),
            q,
          );
    db.prepare("INSERT INTO impressions(payload) VALUES(?)").run(
      JSON.stringify({ q, results }),
    );
    return { results };
  }
  db.prepare("INSERT OR IGNORE INTO inbox VALUES(?,?,?)").run(
    q.event_id,
    name,
    JSON.stringify(q),
  );
  return { status: "aguardando validação" };
}
