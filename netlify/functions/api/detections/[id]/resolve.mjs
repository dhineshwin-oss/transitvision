import { findKV, loadState, saveState, json, err, mapStatusLabel, detectionRow, nowISO } from "../../_lib.mjs";

// PATCH /api/detections/:id/resolve?status=Verified|Resolved|Active
// (status label comes from the UI button; legacy callers without the param
//  default to "resolved", matching the original endpoint design)
export default async (req, context) => {
  if (req.method !== "PATCH") return err("method not allowed", 405);
  const kv = findKV(context);
  const state = await loadState(kv);
  if (!state) return err("database not available", 503);

  const m = req.url.match(/\/detections\/(\d+)\/resolve/);
  if (!m) return err("invalid detection id", 400);
  const id = Number(m[1]);

  const row = state.detections.find((d) => d.id === id);
  if (!row) return err("detection not found", 404);

  const label = new URL(req.url).searchParams.get("status");
  const next = mapStatusLabel(label);
  row.status = next;
  row.resolved_at = next === "resolved" ? nowISO() : null;

  await saveState(kv, state);
  return json(detectionRow(row));
};
