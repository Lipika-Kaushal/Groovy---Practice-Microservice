import os

from dotenv import load_dotenv

load_dotenv()


def service_database_url(service: str) -> str:
    key = f"{service.upper()}_DATABASE_URL"
    return os.getenv(key, f"sqlite:///./{service}.db")


def rabbitmq_url() -> str | None:
    return os.getenv("RABBITMQ_URL")


def catalog_url() -> str:
    return os.getenv("CATALOG_SERVICE_URL", "http://localhost:8001").rstrip("/")
