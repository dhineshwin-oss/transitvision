import { findKV, loadState, saveState, json, err, detectionRow, nowISO } from "./_lib.mjs";

// POST /api/detections  (multipart/form-data from the built-in "+ Add Detection" flow)
// Fields: detection_type, latitude, longitude, description, severity
// Response: the created detection row (numeric id!) — frontend builds "det-<id>".
export default async (req, context) => {
  if (req.method !== "POST") return err("method not allowed", 405);
  const kv = findKV(context);
  const state = await loadState(kv);
  if (!state) return err("database not available", 503);

  let form;
  try {
    form = await req.formData();
  } catch (e) {
    return err("expected multipart/form-data body", 400);
  }

  const type = String(form.get("detection_type") || "pothole").slice(0, 40);
  const lat = Number(form.get("latitude"));
  const lng = Number(form.get("longitude"));
  const description = String(form.get("description") || "Road Hazard").slice(0, 300);
  const severityRaw = String(form.get("severity") || "medium").toLowerCase();
  const severity = ["low", "medium", "high", "critical"].includes(severityRaw) ? severityRaw : "medium";

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return err("invalid coordinates", 400);
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return err("coordinates out of range", 400);

  const row = {
    id: (state.seq.detection = (state.seq.detection || 0) + 1),
    detection_type: type,
    description,
    latitude: lat,
    longitude: lng,
    severity,
    confidence: 0.9,
    image_path: null,
    source: "Citizen Report",
    status: "active",
    created_at: nowISO(),
    resolved_at: null,
  };
  state.detections.push(row);
  await saveState(kv, state);
  return json(detectionRow(row), 201);
};
