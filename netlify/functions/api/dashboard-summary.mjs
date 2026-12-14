import { findKV, loadState, json, err, computeSummary } from "./_lib.mjs";

// GET /api/dashboard-summary
// Keys consumed by the frontend's Ar():
// active_buses, active_detections, resolved_detections, active_alerts,
// critical_alerts, traffic_reports
export default async (req, context) => {
  const kv = findKV(context);
  const state = await loadState(kv);
  if (!state) return err("database not available", 503);
  return json(computeSummary(state));
};
