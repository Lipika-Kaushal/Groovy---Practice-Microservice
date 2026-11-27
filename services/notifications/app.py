import os
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, Header, HTTPException
from sqlalchemy.orm import Session

from services.shared.auth import require_user
from services.shared.config import service_database_url
from services.shared.db import Base, get_session, make_engine, make_session_factory
from .handlers import handle_event
from .repository import NotificationRepository
from .schemas import EventIn, NotificationOut

engine = make_engine(service_database_url("notifications"))
SessionLocal = make_session_factory(engine)


def get_db():
    yield from get_session(SessionLocal)


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(engine)
    yield


app = FastAPI(title="QuickCommerce Notifications", version="1.0.0", lifespan=lifespan)
prefix = "/api/v1/notifications"


@app.get("/health")
@app.get("/api/v1/health")
def health():
    return {"service": "notifications", "status": "ok"}


@app.post(f"{prefix}/events", response_model=NotificationOut | None)
def receive_event(
    event: EventIn,
    db: Session = Depends(get_db),
    event_token: str | None = Header(default=None, alias="X-Event-Token"),
):
    configured_token = os.getenv("EVENT_INGEST_TOKEN")
    if configured_token and event_token != configured_token:
        raise HTTPException(401, "Invalid event token")
    return handle_event(db, event.model_dump())


@app.get(prefix, response_model=list[NotificationOut])
def list_notifications(db: Session = Depends(get_db), claims: dict = Depends(require_user)):
    return NotificationRepository(db).for_user(str(claims["sub"]))

