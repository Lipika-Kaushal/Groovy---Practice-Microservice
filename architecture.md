# Architecture

```mermaid
flowchart LR
  Browser -->|React| Gateway[Nginx API Gateway]
  Gateway --> Catalog
  Gateway --> Cart
  Gateway --> Orders
  Gateway --> Payments
  Gateway --> Notifications
  Cart -->|REST| Catalog
  Orders -->|REST| Cart
  Orders -->|REST| Catalog
  Catalog --> CatalogDB[(catalog_db)]
  Cart --> CartDB[(cart_db)]
  Orders --> OrdersDB[(orders_db)]
  Payments --> PaymentsDB[(payments_db)]
  Notifications --> NotificationsDB[(notifications_db)]
  Orders --> RabbitMQ
  Payments --> RabbitMQ
  RabbitMQ --> Notifications
  Catalog --> Redis
```

Each business service is an independently deployable FastAPI process. PostgreSQL databases, service credentials, migrations, models, repositories, and REST routes are isolated by service. Frontend traffic never calls a backend service directly.

## Communication

- **Synchronous REST:** browsing, cart reads, catalog lookups, and order creation validation.
- **Asynchronous RabbitMQ:** order and payment events, notification delivery, and eventual consistency.
- **Outbox:** orders and payments persist business events locally before best-effort broker publication.
- **Resilience:** HTTP calls use bounded timeouts. Cart and order flows degrade to local catalog samples or continue with recorded cart snapshots when catalog is unavailable.

## Security

JWT bearer tokens are validated through shared helpers. Password and registration identity are managed by the frontend prototype or a future identity service; the services do not expose unauthenticated cross-service mutation. Secrets are environment variables and Docker secrets-style `.env` files are not committed.
