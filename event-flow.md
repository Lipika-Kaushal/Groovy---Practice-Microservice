# Event Flow

```mermaid
sequenceDiagram
  participant Customer
  participant Orders
  participant RabbitMQ
  participant Payments
  participant Notifications

  Customer->>Orders: POST /orders
  Orders->>Orders: Validate cart and items
  Orders->>Orders: Create order and outbox event
  Orders->>RabbitMQ: OrderCreated
  RabbitMQ->>Notifications: Order-created notification
  Customer->>Payments: Initiate and process payment
  Payments->>Payments: Persist payment and outbox event
  Payments->>RabbitMQ: PaymentSuccessful/PaymentFailed
  RabbitMQ->>Orders: Update order status
  RabbitMQ->>Notifications: Payment notification
```

Consumers acknowledge only after durable notification creation. Event IDs and notification deduplication prevent replay duplicates. Pending outbox rows remain in the service database for retry workers. RabbitMQ exchanges and queues should use durable delivery configuration in production.
