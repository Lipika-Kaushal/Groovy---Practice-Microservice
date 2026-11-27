# Groovy Quick Commerce

Groovy is a cream, white, and soft-red grocery storefront with a local Ollama-powered recipe assistant, backed by the QuickCommerce microservices architecture. The assistant sends each prompt to your Ollama model, generates recipes, matches available ingredients against the live catalog, and can add matching items directly to the basket.

The React storefront and Docker Compose orchestration for the complete application are included.

For frontend development, run `cd frontend`, `npm install`, and `npm run dev`. The production build is `npm run build`. The recipe assistant is available at `/recipe-assistant`.

Ollama must be running on the host and have a model installed. The default configuration uses `http://host.docker.internal:11434` and `llama3.2`; copy `.env.example` to `.env` to override `OLLAMA_BASE_URL` or `OLLAMA_MODEL`. On Windows, Docker Desktop can reach the host Ollama service through `host.docker.internal`. If Ollama is not reachable, start it with `OLLAMA_HOST=0.0.0.0:11434` and `ollama serve`. Download the selected model with `ollama pull llama3.2`, then recreate the catalog container with `docker compose up -d --force-recreate catalog`.

Five separately runnable FastAPI services are provided: catalog, cart, orders, payments, and notifications. Shared JWT, SQLAlchemy, event publishing, and catalog fallback helpers live under `services/shared`. Each service owns its models, repository, database URL, and Alembic environment. SQLite works by default for local development/tests; set a service-specific `*_DATABASE_URL` for PostgreSQL.

## Run locally

From this directory, install `pip install -r requirements.txt`, copy `.env.example` to `.env`, then run each service in its own terminal:

```powershell
uvicorn services.catalog.app:app --reload --port 8001
uvicorn services.cart.app:app --reload --port 8002
uvicorn services.orders.app:app --reload --port 8003
uvicorn services.payments.app:app --reload --port 8004
uvicorn services.notifications.app:app --reload --port 8005
```

Each service defaults to its own SQLite file (`catalog.db`, `cart.db`, etc.). For PostgreSQL, set `CATALOG_DATABASE_URL`, `CART_DATABASE_URL`, `ORDERS_DATABASE_URL`, `PAYMENTS_DATABASE_URL`, and `NOTIFICATIONS_DATABASE_URL` independently. Catalog seeds three sample products on startup unless `AUTO_SEED_CATALOG=false`. Each service exposes `/health`, `/api/v1/health`, and its endpoints under `/api/v1`. OpenAPI docs are available at `/docs`.

Protected operations use a shared JWT bearer token (`JWT_SECRET`, `JWT_ALGORITHM`). Tokens can be issued by an identity provider or generated in trusted application code via `services.shared.auth.create_access_token(subject)`. No authentication server or credentials store is bundled.

## Events and delivery guarantees

Orders and payments persist events in their database outboxes before best-effort RabbitMQ publishing. When RabbitMQ is unavailable, the records remain queryable at `/api/v1/orders/outbox/pending` and `/api/v1/payments/outbox/pending` for a deployment-specific retry worker. Set `RABBITMQ_URL` to enable publishing. Run `python -m services.notifications.worker` as a separate process to consume the durable `quickcommerce.notifications` queue. The notifications service also accepts events at `POST /api/v1/notifications/events`; optionally protect ingestion with `EVENT_INGEST_TOKEN` and `X-Event-Token`. Event processing is idempotent.

Cart/order product lookups use the catalog service and fall back to a small local sample catalog when it is unreachable. The cart stores price snapshots; order creation refreshes product price and checks available stock when catalog data is available. Payment processing is a safe simulated provider flow and never handles card credentials.

## Database migrations

Each service has its own `alembic.ini` and initial migration. From this project root, apply the service's migration, for example:

```powershell
$env:CATALOG_DATABASE_URL = "postgresql+psycopg://user:password@localhost:5432/catalog"
alembic -c services/catalog/alembic.ini upgrade head
```

Repeat with the corresponding service config and URL. Use `revision --autogenerate` for later schema changes. Startup `create_all` is intentionally convenient for local SQLite; production deployments should apply Alembic migrations.

## Tests and containers

Run `pytest` from this directory. Tests use an in-memory SQLite database. Each service has a standalone Dockerfile; build with the project root as the Docker build context, for example `docker build -f services/catalog/Dockerfile .`. The root `docker-compose.yml` and `infra/` directory provide companion Nginx gateway and local orchestration configuration.
