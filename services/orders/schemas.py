from datetime import datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict, Field


class OrderItemCreate(BaseModel):
    product_id: int = Field(gt=0)
    quantity: int = Field(gt=0, le=1000)


class OrderCreate(BaseModel):
    items: list[OrderItemCreate] = Field(min_length=1)
    delivery_address: str = Field(min_length=5, max_length=1000)


class OrderItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    product_id: int
    product_name: str
    quantity: int
    unit_price: Decimal


class OrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    user_id: str
    status: str
    total: Decimal
    currency: str
    delivery_address: str
    created_at: datetime
    items: list[OrderItemOut]


class StatusUpdate(BaseModel):
    status: str = Field(pattern="^(confirmed|preparing|out_for_delivery|delivered)$")

