from sqlalchemy.orm import Session

from .models import Notification
from .repository import NotificationRepository

_MESSAGES = {
    "order.created": ("Order placed", "Your order has been received."),
    "order.confirmed": ("Order confirmed", "Your order is confirmed."),
    "order.preparing": ("Order being prepared", "Your order is being prepared."),
    "order.out_for_delivery": ("Order on the way", "Your order is out for delivery."),
    "order.delivered": ("Order delivered", "Your order has been delivered."),
    "order.cancelled": ("Order cancelled", "Your order has been cancelled."),
    "payment.succeeded": ("Payment successful", "Your payment was completed successfully."),
    "payment.failed": ("Payment failed", "Your payment could not be completed."),
}


def handle_event(db: Session, event: dict) -> Notification | None:
    event_id = str(event.get("event_id", ""))
    event_type = str(event.get("event_type", ""))
    payload = event.get("payload") or {}
    user_id = payload.get("user_id")
    if not event_id or not user_id or event_type not in _MESSAGES:
        return None
    existing = NotificationRepository(db).by_event(event_id)
    if existing:
        return existing
    title, message = _MESSAGES[event_type]
    notification = Notification(
        event_id=event_id, event_type=event_type, user_id=str(user_id),
        title=title, message=message, payload=event,
    )
    db.add(notification)
    db.commit()
    db.refresh(notification)
    return notification

