from decimal import Decimal
from pydantic import BaseModel, Field


class ItemMutation(BaseModel):
    product_id: int = Field(gt=0)
    quantity: int = Field(gt=0, le=1000)


class CartItemOut(BaseModel):
    product_id: int
    quantity: int
    unit_price: Decimal
    line_total: Decimal
    product_name: str | None = None


class CartOut(BaseModel):
    id: int
    user_id: str
    items: list[CartItemOut]
    subtotal: Decimal
    currency: str = "USD"

