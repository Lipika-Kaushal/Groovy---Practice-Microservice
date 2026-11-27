import json
import logging
import os
from datetime import datetime, timezone
from typing import Any, Callable
from uuid import uuid4

logger = logging.getLogger(__name__)


def make_event(event_type: str, aggregate_id: str, payload: dict[str, Any]) -> dict[str, Any]:
    return {
        "event_id": str(uuid4()),
        "event_type": event_type,
        "aggregate_id": aggregate_id,
        "occurred_at": datetime.now(timezone.utc).isoformat(),
        "payload": payload,
    }


def publish_event(event: dict[str, Any], routing_key: str | None = None) -> bool:
    """Best-effort RabbitMQ publisher; persisted service outboxes remain the source of truth."""
    url = os.getenv("RABBITMQ_URL")
    if not url:
        return False
    try:
        import pika

        params = pika.URLParameters(url)
        connection = pika.BlockingConnection(params)
        channel = connection.channel()
        channel.exchange_declare(exchange="quickcommerce.events", exchange_type="topic", durable=True)
        channel.basic_publish(
            exchange="quickcommerce.events",
            routing_key=routing_key or event["event_type"],
            body=json.dumps(event),
            properties=pika.BasicProperties(delivery_mode=2, content_type="application/json"),
        )
        connection.close()
        return True
    except Exception:
        logger.exception("RabbitMQ publish failed; event remains available in the service outbox")
        return False


def consume_events(queue_name: str, handler: Callable[[dict[str, Any]], None]) -> None:
    """Run a blocking durable topic-queue consumer; call from a dedicated worker process."""
    url = os.getenv("RABBITMQ_URL")
    if not url:
        raise RuntimeError("RABBITMQ_URL is not configured")
    import pika

    connection = pika.BlockingConnection(pika.URLParameters(url))
    channel = connection.channel()
    channel.exchange_declare(exchange="quickcommerce.events", exchange_type="topic", durable=True)
    channel.queue_declare(queue=queue_name, durable=True)
    channel.queue_bind(exchange="quickcommerce.events", queue=queue_name, routing_key="#")

    def callback(ch, method, properties, body):
        try:
            handler(json.loads(body))
            ch.basic_ack(delivery_tag=method.delivery_tag)
        except Exception:
            logger.exception("Event handler failed")
            ch.basic_nack(delivery_tag=method.delivery_tag, requeue=True)

    channel.basic_qos(prefetch_count=10)
    channel.basic_consume(queue=queue_name, on_message_callback=callback)
    channel.start_consuming()

