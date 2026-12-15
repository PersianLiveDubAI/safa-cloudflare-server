const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
};

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...JSON_HEADERS, ...extraHeaders },
  });
}

function allowedOrigin(request, env) {
  const origin = request.headers.get("Origin");
  const configured = (env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  // If no allowlist is configured, allow non-browser clients.
  // Browser requests with an Origin are denied until an allowlist is set.
  if (!origin) return null;
  if (configured.includes("*")) return origin;
  return configured.includes(origin) ? origin : null;
}

function corsHeaders(request, env) {
  const origin = allowedOrigin(request, env);
  const headers = {
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "content-type, authorization",
    "access-control-max-age": "86400",
    "vary": "Origin",
  };
  if (origin) headers["access-control-allow-origin"] = origin;
  return headers;
}

function authorized(request, env) {
  if (!env.SAFA_CLIENT_TOKEN) return false;
  const header = request.headers.get("Authorization") || "";
  return header === `Bearer ${env.SAFA_CLIENT_TOKEN}`;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = corsHeaders(request, env);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    if (url.pathname === "/health" && request.method === "GET") {
      return json({ ok: true, service: "safa-cloudflare-server" }, 200, cors);
    }

    if (url.pathname !== "/api/gemini/generate" || request.method !== "POST") {
      return json({ error: "Not found" }, 404, cors);
    }

    if (!authorized(request, env)) {
      return json({ error: "Unauthorized" }, 401, cors);
    }

    if (!env.GEMINI_API_KEY) {
      return json({ error: "Server is missing GEMINI_API_KEY secret" }, 500, cors);
    }

    const model = env.GEMINI_MODEL || "gemini-2.0-flash";
    let payload;
    try {
      payload = await request.json();
    } catch {
      return json({ error: "Request body must be valid JSON" }, 400, cors);
    }

    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return json({ error: "JSON body must be an object" }, 400, cors);
    }

    const endpoint =
      `https://generativelanguage.googleapis.com/v1beta/models/` +
      `${encodeURIComponent(model)}:generateContent`;

    try {
      const upstream = await fetch(endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": env.GEMINI_API_KEY,
        },
        body: JSON.stringify(payload),
      });

      const body = await upstream.text();
      return new Response(body, {
        status: upstream.status,
        headers: {
          ...cors,
          "content-type": upstream.headers.get("content-type") ||
            "application/json; charset=utf-8",
          "cache-control": "no-store",
        },
      });
    } catch {
      return json({ error: "Could not reach Gemini API" }, 502, cors);
    }
  },
};
