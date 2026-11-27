# API Documentation

The live OpenAPI interfaces are available when each service is running:

| Service | Swagger |
|---|---|
| Catalog | http://localhost:8001/docs |
| Cart | http://localhost:8002/docs |
| Orders | http://localhost:8003/docs |
| Payments | http://localhost:8004/docs |
| Notifications | http://localhost:8005/docs |

All gateway routes use `/api/v1`:

- `/api/v1/catalog`
- `/api/v1/cart`
- `/api/v1/orders`
- `/api/v1/payments`
- `/api/v1/notifications`

Authentication uses `Authorization: Bearer <jwt>`. Mutating catalog operations, customer carts, orders, and notifications require a token unless explicitly documented as public in local development.
