from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class EventIn(BaseModel):
    event_id: str = Field(min_length=1, max_length=36)
    event_type: str = Field(min_length=1, max_length=100)
    aggregate_id: str
    occurred_at: str
    payload: dict


class NotificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    event_id: str
    event_type: str
    user_id: str
    title: str
    message: str
    payload: dict
    created_at: datetime

