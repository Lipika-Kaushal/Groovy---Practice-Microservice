"""RabbitMQ consumer entry point: python -m services.notifications.worker."""
from services.shared.events import consume_events
from .app import SessionLocal
from .handlers import handle_event


def process_event(event: dict) -> None:
    with SessionLocal() as session:
        handle_event(session, event)


if __name__ == "__main__":
    consume_events("quickcommerce.notifications", process_event)

