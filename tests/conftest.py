import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from services.shared.db import Base
from services.catalog import app as catalog
from services.cart import app as cart
from services.orders import app as orders
from services.payments import app as payments
from services.notifications import app as notifications

APPS = [catalog, cart, orders, payments, notifications]


@pytest.fixture
def db_factory():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    factory = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)

    def override_db():
        session = factory()
        try:
            yield session
        finally:
            session.close()

    for service in APPS:
        service.app.dependency_overrides[service.get_db] = override_db
    yield factory
    for service in APPS:
        service.app.dependency_overrides.clear()
    Base.metadata.drop_all(engine)
    engine.dispose()


@pytest.fixture
def client():
    return {service.__name__.split(".")[-2]: TestClient(service.app) for service in APPS}
