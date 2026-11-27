import asyncio
import json
from decimal import Decimal

from services.shared.auth import require_user
from services.catalog import app as catalog
from services.catalog import recipe_ai
from services.cart import app as cart
from services.orders import app as orders
from services.payments import app as payments
from services.notifications import app as notifications


def _authorize():
    return {"sub": "test-user"}


def test_catalog_create_search_and_category(client, db_factory):
    catalog.app.dependency_overrides[require_user] = _authorize
    response = client["catalog"].post(
        "/api/v1/catalog/categories",
        json={"name": "Produce", "description": "Fresh produce"},
    )
    assert response.status_code == 201
    category_id = response.json()["id"]
    response = client["catalog"].post(
        "/api/v1/catalog/products",
        json={"sku": "APPLE-1", "name": "Green Apple", "price": "1.25", "stock": 12, "category_id": category_id},
    )
    assert response.status_code == 201
    assert client["catalog"].get("/api/v1/catalog/products?q=Green").json()[0]["sku"] == "APPLE-1"
    assert len(client["catalog"].get(f"/api/v1/catalog/products?category_id={category_id}").json()) == 1


def test_recipe_generation_uses_ollama_and_only_matches_catalog(monkeypatch):
    class MockResponse:
        is_error = False
        status_code = 200

        def json(self):
            recipe_data = {
                "recipes": [{
                    "name": "Prompt-specific chickpea bowl",
                    "description": "A quick bowl with a bright lemon dressing.",
                    "time": "20 minutes",
                    "tags": ["vegan", "quick"],
                    "ingredients": [
                        {"label": "Chickpeas", "quantity": "1 cup", "product_name": "  organic chickpeas "},
                        {"label": "Fresh lemon", "quantity": "1", "product_name": "Unavailable Lemon"},
                    ],
                    "steps": ["Warm the chickpeas.", "Add lemon dressing and serve."],
                }]
            }
            return {"message": {"content": json.dumps(recipe_data)}}

    class MockClient:
        def __init__(self, timeout):
            assert timeout == 180.0

        async def __aenter__(self):
            return self

        async def __aexit__(self, *_):
            return None

        async def post(self, url, json):
            assert url == "http://ollama:11434/api/chat"
            assert json["model"] == "llama3.2"
            assert json["stream"] is False
            assert json["messages"][1]["content"] == "vegan chickpea dinner"
            assert "Organic Chickpeas" in json["messages"][0]["content"]
            return MockResponse()

    monkeypatch.setattr(recipe_ai.httpx, "AsyncClient", MockClient)
    result = asyncio.run(recipe_ai.generate_recipes(
        "vegan chickpea dinner",
        ["Organic Chickpeas"],
        "http://ollama:11434/",
        "llama3.2",
    ))

    assert result.recipes[0].name == "Prompt-specific chickpea bowl"
    assert result.recipes[0].ingredients[0].product_name == "Organic Chickpeas"
    assert result.recipes[0].ingredients[1].product_name is None


def test_recipe_generation_reports_unreachable_ollama(monkeypatch):
    class MockClient:
        def __init__(self, timeout):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *_):
            return None

        async def post(self, url, json):
            raise recipe_ai.httpx.ConnectError("connection refused")

    monkeypatch.setattr(recipe_ai.httpx, "AsyncClient", MockClient)
    try:
        asyncio.run(recipe_ai.generate_recipes("quick dinner", [], "http://ollama:11434", "llama3.2"))
    except recipe_ai.RecipeProviderError as exc:
        assert "Could not reach Ollama" in str(exc)
    else:
        raise AssertionError("Expected a helpful Ollama connectivity error")


def test_cart_add_and_total(client, db_factory, monkeypatch):
    cart.app.dependency_overrides[require_user] = _authorize
    monkeypatch.setattr(cart, "get_product", lambda product_id: {"id": product_id, "name": "Banana", "active": True})
    monkeypatch.setattr(cart, "current_price", lambda product_id, fallback=None: Decimal("2.50"))
    response = client["cart"].post("/api/v1/cart/items", json={"product_id": 99, "quantity": 3})
    assert response.status_code == 200
    assert response.json()["subtotal"] == "7.50"
    assert response.json()["items"][0]["quantity"] == 3


def test_order_idempotency_history_and_cancel(client, db_factory, monkeypatch):
    orders.app.dependency_overrides[require_user] = _authorize
    monkeypatch.setattr(orders, "get_product", lambda product_id: {
        "id": product_id, "name": "Organic Bananas", "price": "2.49", "stock": 100, "active": True,
    })
    monkeypatch.setattr(orders, "current_price", lambda product_id, fallback=None: Decimal("2.49"))
    payload = {"items": [{"product_id": 1, "quantity": 2}], "delivery_address": "10 Market Street"}
    headers = {"Idempotency-Key": "order-test-1"}
    first = client["orders"].post("/api/v1/orders", json=payload, headers=headers)
    again = client["orders"].post("/api/v1/orders", json=payload, headers=headers)
    assert first.status_code == 201
    assert again.status_code == 201
    assert first.json()["id"] == again.json()["id"]
    assert first.json()["total"] == "4.98"
    assert len(client["orders"].get("/api/v1/orders").json()) == 1
    cancelled = client["orders"].post(f"/api/v1/orders/{first.json()['id']}/cancel")
    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "cancelled"


def test_payment_idempotency_processing_and_events(client, db_factory):
    payments.app.dependency_overrides[require_user] = _authorize
    payload = {"order_id": 15, "amount": "8.75", "currency": "USD"}
    headers = {"Idempotency-Key": "payment-test-1"}
    initialized = client["payments"].post("/api/v1/payments", json=payload, headers=headers)
    repeated = client["payments"].post("/api/v1/payments", json=payload, headers=headers)
    assert initialized.status_code == 201
    assert initialized.json()["id"] == repeated.json()["id"]
    payment_id = initialized.json()["id"]
    processed = client["payments"].post(f"/api/v1/payments/{payment_id}/process", json={})
    assert processed.json()["status"] == "succeeded"
    assert client["payments"].get(f"/api/v1/payments/{payment_id}").json()["status"] == "succeeded"
    assert client["payments"].get("/api/v1/payments/outbox/pending").json()[0]["event_type"] == "payment.succeeded"


def test_notification_event_is_idempotent(client, db_factory):
    event = {
        "event_id": "event-abc", "event_type": "order.created", "aggregate_id": "1",
        "occurred_at": "2026-01-01T00:00:00Z",
        "payload": {"order_id": 1, "user_id": "test-user", "status": "pending"},
    }
    first = client["notifications"].post("/api/v1/notifications/events", json=event)
    second = client["notifications"].post("/api/v1/notifications/events", json=event)
    assert first.status_code == 200
    assert second.json()["id"] == first.json()["id"]
    notifications.app.dependency_overrides[require_user] = _authorize
    listed = client["notifications"].get("/api/v1/notifications")
    assert listed.status_code == 200
    assert len(listed.json()) == 1
