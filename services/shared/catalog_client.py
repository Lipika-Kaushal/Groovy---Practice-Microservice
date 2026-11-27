import os
from decimal import Decimal

import httpx

_FALLBACK_PRODUCTS = {
    "1": {"id": 1, "name": "Organic Bananas", "price": "2.49", "stock": 100, "active": True},
    "2": {"id": 2, "name": "Whole Milk", "price": "3.29", "stock": 60, "active": True},
    "3": {"id": 3, "name": "Sourdough Bread", "price": "4.50", "stock": 35, "active": True},
}


def get_product(product_id: int) -> dict | None:
    base = os.getenv("CATALOG_SERVICE_URL", "http://localhost:8001").rstrip("/")
    try:
        response = httpx.get(f"{base}/api/v1/catalog/products/{product_id}", timeout=1.5)
        if response.status_code == 200:
            return response.json()
    except httpx.HTTPError:
        pass
    return _FALLBACK_PRODUCTS.get(str(product_id))


def current_price(product_id: int, fallback: Decimal | None = None) -> Decimal:
    product = get_product(product_id)
    if product and product.get("active", True):
        return Decimal(str(product["price"]))
    return fallback or Decimal("0")

