from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from .models import Cart, CartItem


class CartRepository:
    def __init__(self, session: Session):
        self.session = session

    def get_for_user(self, user_id: str) -> Cart:
        cart = self.session.scalar(select(Cart).options(selectinload(Cart.items)).where(Cart.user_id == user_id))
        if cart is None:
            cart = Cart(user_id=user_id)
            self.session.add(cart)
            self.session.commit()
            self.session.refresh(cart)
        return cart

    def get_item(self, cart: Cart, product_id: int) -> CartItem | None:
        return next((item for item in cart.items if item.product_id == product_id), None)

