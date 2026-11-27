from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import Notification


class NotificationRepository:
    def __init__(self, session: Session):
        self.session = session

    def by_event(self, event_id: str) -> Notification | None:
        return self.session.scalar(select(Notification).where(Notification.event_id == event_id))

    def for_user(self, user_id: str) -> list[Notification]:
        return list(self.session.scalars(
            select(Notification).where(Notification.user_id == user_id).order_by(Notification.created_at.desc())
        ))

