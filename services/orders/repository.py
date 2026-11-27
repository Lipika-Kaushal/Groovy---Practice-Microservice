from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from .models import Order, OutboxEvent


class OrderRepository:
    def __init__(self, session: Session):
        self.session = session

    def by_id(self, order_id: int) -> Order | None:
        return self.session.scalar(select(Order).options(selectinload(Order.items)).where(Order.id == order_id))

    def by_idempotency_key(self, user_id: str, key: str) -> Order | None:
        return self.session.scalar(select(Order).options(selectinload(Order.items)).where(
            Order.user_id == user_id, Order.idempotency_key == key
        ))

    def history(self, user_id: str) -> list[Order]:
        return list(self.session.scalars(
            select(Order).options(selectinload(Order.items)).where(Order.user_id == user_id).order_by(Order.created_at.desc())
        ).unique())

    def add_event(self, event: dict) -> OutboxEvent:
        row = OutboxEvent(event_id=event["event_id"], event_type=event["event_type"], payload=event)
        self.session.add(row)
        return row

