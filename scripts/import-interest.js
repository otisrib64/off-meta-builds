import { readFileSync } from "node:fs";
import { invoke } from "../service.js";
if (!process.env.OFF_META_DIR)
  throw Error("Escolha um perfil isolado com OFF_META_DIR");
const { events, patch } = JSON.parse(readFileSync(process.argv[2]));
const revisions = new Map();
for (const event of events.toSorted((a, b) =>
  a.createdAt.localeCompare(b.createdAt),
)) {
  const id = event.buildId + "@" + patch;
  const expected_revision = revisions.get(id) ?? 0;
  const args = {
    build_version_id: id,
    expected_revision,
    event_id: "import:" + event.eventId,
  };
  if (event.type === "set") args.interest = event.stars;
  else if (event.type !== "remove") throw Error("Evento desconhecido");
  const result = invoke(
    event.type === "set" ? "set_interest" : "remove_interest",
    args,
  );
  revisions.set(id, result.revision);
}
console.log(
  "Interesses ativos",
  invoke("list_interests", {}).ratings.filter((r) => r.interest != null).length,
);
