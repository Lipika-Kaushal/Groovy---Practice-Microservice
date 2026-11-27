from contextlib import asynccontextmanager
from decimal import Decimal

from fastapi import Depends, FastAPI, Header, HTTPException, Response
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from services.shared.auth import require_user
from services.shared.catalog_client import get_product, current_price
from services.shared.config import service_database_url
from services.shared.db import Base, get_session, make_engine, make_session_factory
from services.shared.events import make_event, publish_event
from .models import Order, OrderItem, OutboxEvent
from .repository import OrderRepository
from .schemas import OrderCreate, OrderOut, StatusUpdate

engine = make_engine(service_database_url("orders"))
SessionLocal = make_session_factory(engine)
_ALLOWED_TRANSITIONS = {
    "pending": {"confirmed", "cancelled"},
    "confirmed": {"preparing", "cancelled"},
    "preparing": {"out_for_delivery", "cancelled"},
    "out_for_delivery": {"delivered"},
}


def get_db():
    yield from get_session(SessionLocal)


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(engine)
    yield


app = FastAPI(title="QuickCommerce Orders", version="1.0.0", lifespan=lifespan)
prefix = "/api/v1/orders"


def enqueue_order_event(db: Session, event_type: str, order: Order):
    event = make_event(event_type, str(order.id), {
        "order_id": order.id, "user_id": order.user_id, "status": order.status,
        "total": str(order.total), "currency": order.currency,
    })
    row = OutboxEvent(event_id=event["event_id"], event_type=event_type, payload=event)
    db.add(row)
    return row


def publish_outbox(db: Session, row_id: int):
    row = db.get(OutboxEvent, row_id)
    if row and publish_event(row.payload, row.event_type):
        row.published = True
        db.commit()


@app.get("/health")
@app.get("/api/v1/health")
def health():
    return {"service": "orders", "status": "ok"}


@app.post(prefix, response_model=OrderOut, status_code=201)
def create_order(
    data: OrderCreate,
    db: Session = Depends(get_db),
    claims: dict = Depends(require_user),
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
):
    user_id = str(claims["sub"])
    if idempotency_key:
        existing = OrderRepository(db).by_idempotency_key(user_id, idempotency_key)
        if existing:
            return existing
    order = Order(user_id=user_id, idempotency_key=idempotency_key, status="pending", total=Decimal("0.00"), delivery_address=data.delivery_address)
    total = Decimal("0.00")
    for requested in data.items:
        product = get_product(requested.product_id)
        if product is None or not product.get("active", True):
            raise HTTPException(422, f"Product {requested.product_id} is unavailable")
        if int(product.get("stock", requested.quantity)) < requested.quantity:
            raise HTTPException(422, f"Insufficient stock for product {requested.product_id}")
        price = current_price(requested.product_id)
        total += price * requested.quantity
        order.items.append(OrderItem(
            product_id=requested.product_id, product_name=product["name"],
            quantity=requested.quantity, unit_price=price,
        ))
    order.total = total
    db.add(order)
    try:
        db.flush()
        row = enqueue_order_event(db, "order.created", order)
        db.commit()
        db.refresh(order)
        row_id = row.id
    except IntegrityError as exc:
        db.rollback()
        if idempotency_key:
            existing = OrderRepository(db).by_idempotency_key(user_id, idempotency_key)
            if existing:
                return existing
        raise HTTPException(409, "Order could not be created") from exc
    publish_outbox(db, row_id)
    return OrderRepository(db).by_id(order.id)


@app.get(prefix, response_model=list[OrderOut])
def order_history(db: Session = Depends(get_db), claims: dict = Depends(require_user)):
    return OrderRepository(db).history(str(claims["sub"]))


@app.get(f"{prefix}/{{order_id}}", response_model=OrderOut)
def get_order(order_id: int, db: Session = Depends(get_db), claims: dict = Depends(require_user)):
    order = OrderRepository(db).by_id(order_id)
    if order is None or order.user_id != str(claims["sub"]):
        raise HTTPException(404, "Order not found")
    return order


def update_order_status(order: Order, new_status: str, db: Session):
    if new_status not in _ALLOWED_TRANSITIONS.get(order.status, set()):
        raise HTTPException(409, f"Cannot transition order from {order.status} to {new_status}")
    order.status = new_status
    row = enqueue_order_event(db, f"order.{new_status}", order)
    db.commit()
    db.refresh(order)
    publish_outbox(db, row.id)
    return order


@app.patch(f"{prefix}/{{order_id}}/status", response_model=OrderOut)
def update_status(order_id: int, data: StatusUpdate, db: Session = Depends(get_db), claims: dict = Depends(require_user)):
    order = OrderRepository(db).by_id(order_id)
    if order is None or order.user_id != str(claims["sub"]):
        raise HTTPException(404, "Order not found")
    return update_order_status(order, data.status, db)


@app.post(f"{prefix}/{{order_id}}/cancel", response_model=OrderOut)
def cancel_order(order_id: int, db: Session = Depends(get_db), claims: dict = Depends(require_user)):
    order = OrderRepository(db).by_id(order_id)
    if order is None or order.user_id != str(claims["sub"]):
        raise HTTPException(404, "Order not found")
    return update_order_status(order, "cancelled", db)


@app.get(f"{prefix}/outbox/pending")
def pending_events(db: Session = Depends(get_db), _: dict = Depends(require_user)):
    return [{"id": row.id, "event_id": row.event_id, "event_type": row.event_type, "payload": row.payload}
            for row in db.query(OutboxEvent).filter(OutboxEvent.published.is_(False)).order_by(OutboxEvent.id)]
