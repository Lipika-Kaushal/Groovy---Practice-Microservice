from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import Payment


class PaymentRepository:
    def __init__(self, session: Session):
        self.session = session

    def by_id(self, payment_id: int) -> Payment | None:
        return self.session.get(Payment, payment_id)

    def by_key(self, user_id: str, key: str) -> Payment | None:
        return self.session.scalar(select(Payment).where(Payment.user_id == user_id, Payment.idempotency_key == key))

    def history_for_order(self, order_id: int, user_id: str) -> list[Payment]:
        return list(self.session.scalars(select(Payment).where(Payment.order_id == order_id, Payment.user_id == user_id)))

