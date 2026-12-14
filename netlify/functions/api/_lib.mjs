// TransitVision AI — shared store for the /api functions.
// Single-key KV design: the whole incident state lives in one JSON document
// under the key "state". Scale is tiny (hundreds of rows max), so this is
// simple and fast. Read-modify-write is fine at this concurrency level.

const STATE_KEY = "state";
const SEED_VERSION = 1;

// ---------------------------------------------------------------- utilities

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

export function err(message, status = 500) {
  return json({ error: message }, status);
}

// Find the injected KV binding regardless of the exact binding name Netlify
// chose for this deploy (varies by runtime/bucket naming rules).
export function findKV(context) {
  const scan = (ns) => {
    if (!ns) return null;
    for (const k of Object.keys(ns)) {
      const v = ns[k];
      if (v && typeof v.get === "function" && typeof v.put === "function") return v;
    }
    return null;
  };
  return (
    scan(context && context.binding) ||
    scan(globalThis.bindings) ||
    scan(globalThis.context && globalThis.context.binding)
  );
}

export function nowISO() {
  return new Date().toISOString();
}

// ------------------------------------------------------------------ seeding

function det(id, detection_type, description, latitude, longitude, severity, status, created_at, extra = {}) {
  return {
    id,
    detection_type,
    description,
    latitude,
    longitude,
    severity,
    confidence: extra.confidence ?? 0.93,
    image_path: extra.image_path ?? null,
    source: extra.source ?? "Citizen Report",
    status,
    created_at,
    resolved_at: status === "resolved" ? created_at : null,
  };
}

function alert(id, title, description, latitude, longitude, severity, status, created_at) {
  return { id, title, description, latitude, longitude, severity, status, created_at };
}

function traf(id, traffic_type, description, latitude, longitude, congestion_level, status, created_at) {
  return { id, traffic_type, description, latitude, longitude, congestion_level, status, created_at };
}

export function seedState() {
  const h = (hoursAgo) => new Date(Date.now() - hoursAgo * 3600 * 1000).toISOString();
  return {
    v: SEED_VERSION,
    seeded: nowISO(),
    seq: { detection: 10, alert: 5, traffic: 5 },
    detections: [
      det(1, "pothole", "Deep pothole on Avinashi Road near Anna Silai signal; two-wheeler skid reported", 10.9891, 76.9772, "high", "active", h(3), { source: "Bus Camera AI" }),
      det(2, "pothole", "Cluster of potholes on Gandhipuram 100 Feet Road, water collects at night", 10.9982, 76.9541, "medium", "active", h(7), { source: "Bus Camera AI" }),
      det(3, "waterlogging", "Waterlogging at Mettupalayam Road crossing after rain, depth ~20cm", 11.0412, 76.9331, "high", "active", h(1), { source: "Citizen Report" }),
      det(4, "pothole", "Fresh pothole near Lakshmi Mills gate on Sulaiman Karim Road", 11.0052, 76.9571, "medium", "investigating", h(26), { source: "Citizen Report" }),
      det(5, "infrastructure", "Broken signal pole on Trichy Road at Keeripatti junction", 11.0061, 77.0142, "critical", "active", h(5), { source: "Citizen Report" }),
      det(6, "pothole", "Pothole chain on Kovaipalayam flyover approach (down ramp)", 11.0211, 77.0121, "low", "resolved", h(72), { source: "Highways Dept" }),
      det(7, "waterlogging", "Drain blockage at Cross Cut Road, water spills onto carriageway", 10.9871, 76.9512, "medium", "resolved", h(96), { source: "Citizen Report" }),
      det(8, "pothole", "Major pothole on Sathyamangalam Road near Saravanampatti bus stand", 11.0333, 76.9171, "high", "resolved", h(120), { source: "Bus Camera AI" }),
      det(9, "infrastructure", "Falling pavement slabs at Thiruvalluvar Bus Stand entrance", 10.9962, 76.9546, "medium", "investigating", h(10), { source: "Citizen Report" }),
      det(10, "pothole", "Pothole near Avinashi Road signal at Avinashi East", 11.0121, 76.9721, "low", "resolved", h(160), { source: "Citizen Report" }),
    ],
    alerts: [
      alert(1, "Hit & run reported near Gandhipuram signal", "White sedan struck a scooter and fled; ANPR fragment TN 38 AB 4*** captured by junction camera", 10.9975, 76.9533, "critical", "active", h(2)),
      alert(2, "Two-wheeler accident at Sulam junction", "Three-vehicle scrape during morning rush; no serious injuries, minor congestion", 10.9925, 76.9595, "high", "investigating", h(9)),
      alert(3, "Bus route deviation — TN 38 N 9876", "Route 3A bus reported detour via Keeripatti; GPS shows 4.2 km deviation", 11.0081, 77.0181, "medium", "active", h(4)),
      alert(4, "Overloaded goods vehicle on NH 44", "TATA trailer exceeding load limit near Avinashi border checkpoint", 11.0011, 76.9791, "medium", "resolved", h(50)),
      alert(5, "Pedestrian collision at RS Puram flyover", "E-rickshaw hit pedestrian at unmarked crossing; traffic police on site", 11.0031, 77.0061, "high", "resolved", h(78)),
    ],
    traffic: [
      traf(1, "congestion", "Heavy congestion on Avinashi Road (Anna Silai to Avinashi East), 18 min delay", 10.9911, 76.9742, "High", "active", h(1)),
      traf(2, "congestion", "Gandhipuram signal queue spilling onto Bharathiar Road during rush hour", 10.9968, 76.9529, "High", "active", h(2)),
      traf(3, "waterlogging", "Waterlogging slowing traffic at Vysial Street underbridge", 11.0091, 76.9491, "Medium", "active", h(3)),
      traf(4, "congestion", "Mettupalayam Road jam near railway overbridge, long freight queue", 11.0391, 76.9291, "Medium", "resolved", h(20)),
      traf(5, "congestion", "Trichy Road bottleneck at Kovaipalayam toll approach", 11.0151, 77.0201, "Low", "resolved", h(44)),
    ],
  };
}

// ------------------------------------------------------------- load / save

export async function loadState(kv) {
  if (!kv) return null;
  try {
    const raw = await kv.get(STATE_KEY, "json");
    if (raw && raw.v === SEED_VERSION && Array.isArray(raw.detections)) return raw;
  } catch (e) {
    console.warn("KV read failed:", e && e.message);
  }
  const seeded = seedState();
  try {
    await kv.put(STATE_KEY, JSON.stringify(seeded));
  } catch (e) {
    console.warn("KV seed write failed:", e && e.message);
  }
  return seeded;
}

export async function saveState(kv, state) {
  await kv.put(STATE_KEY, JSON.stringify(state));
}

// ------------------------------------------------------------------ status

// UI labels -> storage statuses (matches the frontend's Uv() mapping:
// resolved -> "Resolved", investigating -> "Verified", anything else -> "Active")
export function mapStatusLabel(label) {
  if (!label) return "resolved"; // legacy default: /resolve without param
  const s = String(label).trim().toLowerCase();
  if (s === "verified" || s === "investigating") return "investigating";
  if (s === "resolved" || s === "resolve") return "resolved";
  return "active"; // "active", "reopened", "unverified", ...
}

export function isResolved(row) {
  return row && row.status === "resolved";
}

// ------------------------------------------------------------------- stats

export function computeSummary(state) {
  const open = (rows) => rows.filter((r) => !isResolved(r));
  const detections = state.detections || [];
  const alerts = state.alerts || [];
  const traffic = state.traffic || [];
  return {
    active_buses: 18, // static: fleet telemetry not stored in this backend
    active_detections: open(detections).length,
    resolved_detections: detections.length - open(detections).length,
    active_alerts: open(alerts).length,
    critical_alerts: open(alerts).filter((a) => a.severity === "critical").length,
    traffic_reports: open(traffic).length,
  };
}

// ------------------------------------------------------------------- rows

export function detectionRow(d) {
  return {
    id: d.id,
    detection_type: d.detection_type,
    description: d.description,
    latitude: Number(d.latitude),
    longitude: Number(d.longitude),
    severity: d.severity || "medium",
    confidence: d.confidence ?? 0.92,
    image_path: d.image_path || null,
    source: d.source || "Citizen Report",
    status: d.status || "active",
    created_at: d.created_at,
    resolved_at: d.resolved_at || null,
  };
}

export function alertRow(a) {
  return {
    id: a.id,
    title: a.title,
    description: a.description,
    latitude: Number(a.latitude),
    longitude: Number(a.longitude),
    severity: a.severity || "medium",
    status: a.status || "active",
    created_at: a.created_at,
  };
}

export function trafficRow(t) {
  return {
    id: t.id,
    traffic_type: t.traffic_type || "congestion",
    description: t.description,
    latitude: Number(t.latitude),
    longitude: Number(t.longitude),
    congestion_level: t.congestion_level || "High",
    status: t.status || "active",
    created_at: t.created_at,
  };
}
