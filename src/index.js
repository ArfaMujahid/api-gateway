/**
 * api-gateway
 * ----------------------------------------------------------------------------
 * The platform's single external entry point. It owns NO data. Its only job is
 * to route inbound requests to the correct internal service and stream the
 * response back, hiding the internal topology from the outside world.
 *
 *   /api/users/*  -> user-service  (USER_SERVICE_URL,  default :8081)
 *   /api/orders/* -> order-service (ORDER_SERVICE_URL, default :8082)
 *
 * Route prefixes are part of the contract:
 *   workspace/shared-contracts/api-specs/api-gateway.openapi.yaml
 *
 * Built on Node's `http` module + global `fetch` (Node 18+) — zero dependencies.
 */

const http = require("http");

const PORT = process.env.PORT || 8080;

// Upstreams are env-overridable so the gateway works locally and in any cluster.
const USER_SERVICE_URL = process.env.USER_SERVICE_URL || "http://localhost:8081";
const ORDER_SERVICE_URL = process.env.ORDER_SERVICE_URL || "http://localhost:8082";

function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(payload),
  });
  res.end(payload);
}

/**
 * Forward the request to `upstreamBase`, stripping the `/api/<name>` prefix.
 * e.g. gateway path /api/users/u_1  ->  user-service path /users/u_1
 */
async function proxy(req, res, upstreamBase, prefix) {
  const downstreamPath = req.url.slice(prefix.length) || "/";
  const target = `${upstreamBase}${downstreamPath}`;

  // Collect the body (if any) so POST/PUT pass through intact.
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = chunks.length ? Buffer.concat(chunks) : undefined;

  try {
    const upstream = await fetch(target, {
      method: req.method,
      headers: { "Content-Type": req.headers["content-type"] || "application/json" },
      body: ["GET", "HEAD"].includes(req.method) ? undefined : body,
    });
    const text = await upstream.text();
    res.writeHead(upstream.status, { "Content-Type": "application/json" });
    res.end(text);
  } catch {
    // Upstream down -> graceful 502 instead of a gateway crash.
    sendJson(res, 502, { error: "upstream service unavailable" });
  }
}

const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    return sendJson(res, 200, { status: "ok", service: "api-gateway" });
  }

  // Strip only the "/api" prefix so the service's own path survives:
  //   /api/users/u_1  -> user-service  /users/u_1
  //   /api/orders     -> order-service /orders
  if (req.url.startsWith("/api/users")) {
    return proxy(req, res, USER_SERVICE_URL, "/api");
  }
  if (req.url.startsWith("/api/orders")) {
    return proxy(req, res, ORDER_SERVICE_URL, "/api");
  }

  sendJson(res, 404, { error: "no route — use /api/users/* or /api/orders/*" });
});

server.listen(PORT, () => {
  console.log(`[api-gateway] listening on http://localhost:${PORT}`);
  console.log(`[api-gateway] /api/users  -> ${USER_SERVICE_URL}`);
  console.log(`[api-gateway] /api/orders -> ${ORDER_SERVICE_URL}`);
});
