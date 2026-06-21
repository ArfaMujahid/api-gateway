# api-gateway

Single external entry point; routes `/api/users/*` to user-service and
`/api/orders/*` to order-service. Owns no data. Independent repo, consumed as a
submodule by the [`AISLCTesting`](https://github.com/arfamujahid12/AISLCTesting) workspace.

```bash
npm start   # -> http://localhost:8080
curl localhost:8080/api/users/u_1
```

See [`CLAUDE.md`](./CLAUDE.md) for responsibilities and rules.
