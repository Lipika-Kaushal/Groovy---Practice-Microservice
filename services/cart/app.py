from decimal import Decimal
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException, Response
from sqlalchemy.orm import Session

from services.shared.auth import require_user
from services.shared.catalog_client import get_product, current_price
from services.shared.config import service_database_url
from services.shared.db import Base, get_session, make_engine, make_session_factory
from .models import Cart, CartItem
from .repository import CartRepository
from .schemas import CartItemOut, CartOut, ItemMutation

engine = make_engine(service_database_url("cart"))
SessionLocal = make_session_factory(engine)


def get_db():
    yield from get_session(SessionLocal)


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(engine)
    yield


app = FastAPI(title="QuickCommerce Cart", version="1.0.0", lifespan=lifespan)
prefix = "/api/v1/cart"


def serialize_cart(cart: Cart) -> CartOut:
    result = []
    subtotal = Decimal("0.00")
    for item in cart.items:
        line_total = item.unit_price * item.quantity
        subtotal += line_total
        product = get_product(item.product_id)
        result.append(CartItemOut(
            product_id=item.product_id,
            quantity=item.quantity,
            unit_price=item.unit_price,
            line_total=line_total,
            product_name=product.get("name") if product else None,
        ))
    return CartOut(id=cart.id, user_id=cart.user_id, items=result, subtotal=subtotal)


def owned_cart(db: Session, claims: dict) -> Cart:
    user_id = str(claims["sub"])
    return CartRepository(db).get_for_user(user_id)


@app.get("/health")
@app.get("/api/v1/health")
def health():
    return {"service": "cart", "status": "ok"}


@app.get(prefix, response_model=CartOut)
def get_cart(db: Session = Depends(get_db), claims: dict = Depends(require_user)):
    return serialize_cart(owned_cart(db, claims))


@app.post(f"{prefix}/items", response_model=CartOut)
def add_item(data: ItemMutation, db: Session = Depends(get_db), claims: dict = Depends(require_user)):
    cart = owned_cart(db, claims)
    product = get_product(data.product_id)
    if product is None or not product.get("active", True):
        raise HTTPException(404, "Product not found")
    item = CartRepository(db).get_item(cart, data.product_id)
    price = current_price(data.product_id, item.unit_price if item else None)
    if item:
        item.quantity += data.quantity
        item.unit_price = price
    else:
        item = CartItem(product_id=data.product_id, quantity=data.quantity, unit_price=price)
        cart.items.append(item)
    db.commit()
    cart = CartRepository(db).get_for_user(cart.user_id)
    return serialize_cart(cart)


@app.put(f"{prefix}/items/{{product_id}}", response_model=CartOut)
def set_item_quantity(product_id: int, data: ItemMutation, db: Session = Depends(get_db), claims: dict = Depends(require_user)):
    if data.product_id != product_id:
        raise HTTPException(400, "Path product_id must match request body")
    cart = owned_cart(db, claims)
    item = CartRepository(db).get_item(cart, product_id)
    if item is None:
        raise HTTPException(404, "Cart item not found")
    item.quantity = data.quantity
    db.commit()
    return serialize_cart(CartRepository(db).get_for_user(cart.user_id))


@app.delete(f"{prefix}/items/{{product_id}}", response_model=CartOut)
def remove_item(product_id: int, db: Session = Depends(get_db), claims: dict = Depends(require_user)):
    cart = owned_cart(db, claims)
    item = CartRepository(db).get_item(cart, product_id)
    if item is None:
        raise HTTPException(404, "Cart item not found")
    db.delete(item)
    db.commit()
    return serialize_cart(CartRepository(db).get_for_user(cart.user_id))


@app.delete(prefix, status_code=204)
def clear_cart(db: Session = Depends(get_db), claims: dict = Depends(require_user)):
    cart = owned_cart(db, claims)
    cart.items.clear()
    db.commit()
    return Response(status_code=204)
