# Quick commerce frontend

Responsive React + TypeScript storefront built with Vite, Tailwind CSS, Lucide React, and React Router.

## Run locally

```bash
npm install
npm run dev
```

Vite proxies `/api/v1` requests to `http://localhost:8080`. If the catalog service is not available, the storefront uses its built-in sample catalog and keeps shopping flows working with browser-persisted cart, account, notification, and order data.

## Build / container

```bash
npm run build
docker build -t quick-commerce-frontend .
```

Catalog, cart, order, payment, and notification requests use the `/api/v1` gateway prefix. Public product imagery is configured centrally in `src/data/catalog.ts`.
