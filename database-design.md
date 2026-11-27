# Database Design

| Service | Database | Primary responsibility |
|---|---|---|
| Catalog | catalog_db | Product, category, price, and stock data |
| Cart | cart_db | Customer cart and price snapshots |
| Orders | orders_db | Order lifecycle, items, status, and outbox |
| Payments | payments_db | Payment records, idempotency keys, and outbox |
| Notifications | notifications_db | In-app and simulated email records |

No service opens another service's database. Service-to-service data is obtained by REST or RabbitMQ events. SQLite fallback is used for tests and standalone local development; PostgreSQL is configured for Docker Compose.
