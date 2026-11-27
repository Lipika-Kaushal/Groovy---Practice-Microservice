from contextlib import asynccontextmanager
from uuid import uuid4

from fastapi import Depends, FastAPI, Header, HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from services.shared.auth import require_user
from services.shared.config import service_database_url
from services.shared.db import Base, get_session, make_engine, make_session_factory
from services.shared.events import make_event, publish_event
from .models import Payment, PaymentOutboxEvent
from .repository import PaymentRepository
from .schemas import PaymentInit, PaymentOut, PaymentProcess

engine = make_engine(service_database_url("payments"))
SessionLocal = make_session_factory(engine)


def get_db():
    yield from get_session(SessionLocal)


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(engine)
    yield


app = FastAPI(title="QuickCommerce Payments", version="1.0.0", lifespan=lifespan)
prefix = "/api/v1/payments"


def record_event(db: Session, payment: Payment, outcome: str) -> PaymentOutboxEvent:
    event_type = f"payment.{outcome}"
    event = make_event(event_type, str(payment.id), {
        "payment_id": payment.id, "order_id": payment.order_id, "user_id": payment.user_id,
        "amount": str(payment.amount), "currency": payment.currency, "status": payment.status,
    })
    row = PaymentOutboxEvent(event_id=event["event_id"], event_type=event_type, payload=event)
    db.add(row)
    return row


def publish_outbox(db: Session, row_id: int):
    row = db.get(PaymentOutboxEvent, row_id)
    if row and publish_event(row.payload, row.event_type):
        row.published = True
        db.commit()


@app.get("/health")
@app.get("/api/v1/health")
def health():
    return {"service": "payments", "status": "ok"}


@app.post(prefix, response_model=PaymentOut, status_code=201)
def initialize_payment(
    data: PaymentInit,
    db: Session = Depends(get_db),
    claims: dict = Depends(require_user),
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
):
    user_id = str(claims["sub"])
    if idempotency_key:
        existing = PaymentRepository(db).by_key(user_id, idempotency_key)
        if existing:
            return existing
    payment = Payment(
        order_id=data.order_id, user_id=user_id, idempotency_key=idempotency_key,
        amount=data.amount, currency=data.currency.upper(), status="initialized",
    )
    db.add(payment)
    try:
        db.commit()
        db.refresh(payment)
    except IntegrityError as exc:
        db.rollback()
        if idempotency_key:
            existing = PaymentRepository(db).by_key(user_id, idempotency_key)
            if existing:
                return existing
        raise HTTPException(409, "Payment could not be initialized") from exc
    return payment


@app.post(f"{prefix}/{{payment_id}}/process", response_model=PaymentOut)
def process_payment(payment_id: int, data: PaymentProcess, db: Session = Depends(get_db), claims: dict = Depends(require_user)):
    payment = PaymentRepository(db).by_id(payment_id)
    if payment is None or payment.user_id != str(claims["sub"]):
        raise HTTPException(404, "Payment not found")
    if payment.status in {"succeeded", "failed"}:
        return payment
    if payment.status != "initialized":
        raise HTTPException(409, "Payment cannot be processed in its current state")
    payment.status = "failed" if data.simulate_failure else "succeeded"
    payment.provider_reference = f"sim_{uuid4().hex[:16]}"
    row = record_event(db, payment, payment.status)
    db.commit()
    db.refresh(payment)
    row_id = row.id
    publish_outbox(db, row_id)
    return payment


@app.get(f"{prefix}/{{payment_id}}", response_model=PaymentOut)
def payment_status(payment_id: int, db: Session = Depends(get_db), claims: dict = Depends(require_user)):
    payment = PaymentRepository(db).by_id(payment_id)
    if payment is None or payment.user_id != str(claims["sub"]):
        raise HTTPException(404, "Payment not found")
    return payment


@app.get(f"{prefix}/orders/{{order_id}}", response_model=list[PaymentOut])
def payments_for_order(order_id: int, db: Session = Depends(get_db), claims: dict = Depends(require_user)):
    return PaymentRepository(db).history_for_order(order_id, str(claims["sub"]))


@app.get(f"{prefix}/outbox/pending")
def pending_events(db: Session = Depends(get_db), _: dict = Depends(require_user)):
    return [{"id": row.id, "event_id": row.event_id, "event_type": row.event_type, "payload": row.payload}
            for row in db.query(PaymentOutboxEvent).filter(PaymentOutboxEvent.published.is_(False)).order_by(PaymentOutboxEvent.id)]
