import { findKV, loadState, saveState, json, err, mapStatusLabel, alertRow } from "../../_lib.mjs";

// PATCH /api/alerts/:id/resolve?status=...
export default async (req, context) => {
  if (req.method !== "PATCH") return err("method not allowed", 405);
  const kv = findKV(context);
  const state = await loadState(kv);
  if (!state) return err("database not available", 503);

  const m = req.url.match(/\/alerts\/(\d+)\/resolve/);
  if (!m) return err("invalid alert id", 400);
  const id = Number(m[1]);

  const row = state.alerts.find((a) => a.id === id);
  if (!row) return err("alert not found", 404);

  const label = new URL(req.url).searchParams.get("status");
  row.status = mapStatusLabel(label);

  await saveState(kv, state);
  return json(alertRow(row));
};
