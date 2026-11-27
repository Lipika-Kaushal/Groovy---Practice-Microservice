from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from .models import Category, Product


class CatalogRepository:
    def __init__(self, session: Session):
        self.session = session

    def get_product(self, product_id: int) -> Product | None:
        return self.session.get(Product, product_id)

    def list_products(self, query: str | None = None, category_id: int | None = None) -> list[Product]:
        statement = select(Product).where(Product.active.is_(True))
        if query:
            term = f"%{query}%"
            statement = statement.where(or_(Product.name.ilike(term), Product.description.ilike(term), Product.sku.ilike(term)))
        if category_id is not None:
            statement = statement.where(Product.category_id == category_id)
        return list(self.session.scalars(statement.order_by(Product.id)))

    def get_category(self, category_id: int) -> Category | None:
        return self.session.get(Category, category_id)

