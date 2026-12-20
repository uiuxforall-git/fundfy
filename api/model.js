// Fundfy model proxy (Vercel serverless function).
// The browser calls /api/model; this function forwards to the self-hosted
// fine-tuned Qwen server. MODEL_SERVER_URL and MODEL_SERVER_KEY live in
// Vercel environment variables only — never in the frontend or the repo.
// When the GPU server is not configured, returns an honest 503 so the
// frontend shows its labeled builtin-template fallback.
const ALLOWED = [
  "/health",
  "/v1/chat",
  "/v1/cofounder/analyze",
  "/v1/profile/optimize",
  "/v1/readiness/score",
  "/v1/meeting/simulate",
  "/v1/documents/generate",
  "/v1/opportunities/match",
];

module.exports = async (req, res) => {
  const base = (process.env.MODEL_SERVER_URL || "").replace(/\/$/, "");
  const key = process.env.MODEL_SERVER_KEY || "";
  const path = req.method === "GET" ? "/health" : (req.body && req.body.path) || "";
  if (!ALLOWED.includes(path)) {
    return res.status(400).json({ error: "path not allowed", allowed: ALLOWED });
  }
  if (!base) {
    return res.status(503).json({
      error: "model server not configured",
      detail: "Set MODEL_SERVER_URL (and MODEL_SERVER_KEY) in Vercel env vars to the GPU model server.",
    });
  }
  try {
    const upstream = await fetch(base + path, {
      method: req.method === "GET" ? "GET" : "POST",
      headers: {
        "Content-Type": "application/json",
        ...(key ? { Authorization: "Bearer " + key } : {}),
      },
      body: req.method === "GET" ? undefined : JSON.stringify((req.body && req.body.payload) || {}),
    });
    const text = await upstream.text();
    let data;
    try { data = JSON.parse(text); } catch { data = { error: text.slice(0, 500) }; }
    return res.status(upstream.status).json(data);
  } catch (e) {
    return res.status(502).json({ error: "model server unreachable", detail: String(e.message || e) });
  }
};
