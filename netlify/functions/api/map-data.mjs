import { findKV, loadState, json, err, detectionRow, alertRow, trafficRow } from "./_lib.mjs";

// GET /api/map-data  ->  { detections: [...], alerts: [...], traffic: [...] }
// (shape consumed by the frontend's Uv() transform)
export default async (req, context) => {
  const kv = findKV(context);
  const state = await loadState(kv);
  if (!state) return err("database not available", 503);
  return json({
    detections: state.detections.map(detectionRow),
    alerts: state.alerts.map(alertRow),
    traffic: state.traffic.map(trafficRow),
  });
};
