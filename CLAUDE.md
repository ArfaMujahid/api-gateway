# CLAUDE.md — api-gateway

> This is a **child** repo, consumed as a git submodule by the `AISLCTesting`
> workspace. Read the workspace-root `CLAUDE.md` for cross-service rules. This
> file covers only what is specific to api-gateway.

## Responsibility
The platform's **single external entry point**. It owns **no data**. It routes
inbound traffic to the right internal service and forwards the response back,
hiding the internal topology from clients.

## Routing (source of truth)
`shared-contracts/api-specs/api-gateway.openapi.yaml` in the workspace.

| Incoming prefix   | Forwarded to              |
|-------------------|---------------------------|
| `/api/users/*`    | user-service  (`:8081`)   |
| `/api/orders/*`   | order-service (`:8082`)   |
| `/health`         | handled locally           |

The `/api/<name>` prefix is stripped before forwarding
(`/api/users/u_1` → user-service `/users/u_1`).

## Run it
```bash
npm start          # node src/index.js  -> http://localhost:8080
# Override upstreams when not running everything on localhost:
USER_SERVICE_URL=... ORDER_SERVICE_URL=... npm start
```

## Rules specific to this service
- Stay **stateless** — no business logic, no data ownership, just routing.
- If an upstream is unreachable, return `502` rather than crashing.
- When a new service needs external exposure, add a route here AND update the
  gateway spec in `shared-contracts/`.

## Tech
Node 18+ (`http` + global `fetch`), no dependencies. Port `8080`.
