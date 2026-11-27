import os
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from services.shared.auth import require_user
from services.shared.config import service_database_url
from services.shared.db import Base, get_session, make_engine, make_session_factory
from .models import Category, Product
from .repository import CatalogRepository
from .recipe_ai import RecipeProviderError, generate_recipes
from .schemas import (
    CategoryCreate,
    CategoryOut,
    ProductCreate,
    ProductOut,
    ProductUpdate,
    RecipeGenerateRequest,
    RecipeGenerateResponse,
)

engine = make_engine(service_database_url("catalog"))
SessionLocal = make_session_factory(engine)


def get_db():
    yield from get_session(SessionLocal)


def seed_catalog(session: Session) -> None:
    category_specs = {
        "Fruits": "Fresh seasonal fruit",
        "Vegetables": "Fresh produce and greens",
        "Dairy & Eggs": "Milk, eggs, and chilled essentials",
        "Bakery": "Freshly baked bread and treats",
        "Snacks": "Everyday snacks and pantry treats",
        "Beverages": "Coffee and refreshing drinks",
    }
    category_rows = {
        name: session.scalar(select(Category).where(Category.name == name))
        for name in category_specs
    }
    for name, description in category_specs.items():
        if category_rows[name] is None:
            category_rows[name] = Category(name=name, description=description)
            session.add(category_rows[name])
    session.flush()

    seed_products = [
        ("QC-BAN-001", "Organic Bananas", "Naturally sweet, perfectly ripe bananas.", "42.00", 100, "Fruits"),
        ("QC-STR-001", "Fresh Strawberries", "Juicy, hand-picked strawberries.", "119.00", 45, "Fruits"),
        ("QC-AVO-001", "Hass Avocado", "Creamy Hass avocado, ready for toast.", "89.00", 32, "Fruits"),
        ("QC-TOM-001", "Hybrid Tomatoes", "Farm-fresh, juicy cooking tomatoes.", "32.00", 80, "Vegetables"),
        ("QC-SPN-001", "Baby Spinach", "Tender baby spinach leaves, ready to use.", "49.00", 40, "Vegetables"),
        ("QC-MIL-001", "Farm Fresh Toned Milk", "Creamy everyday milk from local dairy farms.", "32.00", 60, "Dairy & Eggs"),
        ("QC-EGG-001", "Classic White Eggs", "Fresh farm eggs, carefully selected.", "78.00", 35, "Dairy & Eggs"),
        ("QC-YOG-001", "Greek Yogurt", "Thick, creamy, protein-rich yogurt.", "65.00", 28, "Dairy & Eggs"),
        ("QC-BRD-001", "Sourdough Bread", "Golden crust and a soft, slow-fermented center.", "89.00", 24, "Bakery"),
        ("QC-CHK-001", "Sea Salt Potato Chips", "Crunchy potato chips with a sprinkle of sea salt.", "35.00", 75, "Snacks"),
        ("QC-ORG-001", "Nagpur Oranges", "Sweet, tangy oranges bursting with freshness.", "75.00", 55, "Fruits"),
        ("QC-COF-001", "Cold Brew Coffee", "Smooth, slow-steeped coffee for a pick-me-up.", "110.00", 30, "Beverages"),
    ]
    for sku, name, description, price, stock, category_name in seed_products:
        product = session.scalar(select(Product).where(Product.sku == sku))
        if product is None:
            product = Product(sku=sku, name=name)
            session.add(product)
        product.name = name
        product.description = description
        product.price = price
        product.stock = stock
        product.active = True
        product.category_id = category_rows[category_name].id
    session.commit()


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(engine)
    if os.getenv("AUTO_SEED_CATALOG", "true").lower() in {"1", "true", "yes"}:
        with SessionLocal() as session:
            seed_catalog(session)
    yield


app = FastAPI(title="QuickCommerce Catalog", version="1.0.0", lifespan=lifespan)
router_prefix = "/api/v1/catalog"


@app.get("/health")
@app.get("/api/v1/health")
def health():
    return {"service": "catalog", "status": "ok"}


@app.get(f"{router_prefix}/products", response_model=list[ProductOut])
def list_products(q: str | None = None, category_id: int | None = None, db: Session = Depends(get_db)):
    return CatalogRepository(db).list_products(q, category_id)


@app.get(f"{router_prefix}/products/{{product_id}}", response_model=ProductOut)
def get_product(product_id: int, db: Session = Depends(get_db)):
    product = CatalogRepository(db).get_product(product_id)
    if not product or not product.active:
        raise HTTPException(404, "Product not found")
    return product


@app.post(f"{router_prefix}/products", response_model=ProductOut, status_code=201)
def create_product(data: ProductCreate, db: Session = Depends(get_db), _: dict = Depends(require_user)):
    if data.category_id is not None and not db.get(Category, data.category_id):
        raise HTTPException(404, "Category not found")
    product = Product(**data.model_dump())
    db.add(product)
    try:
        db.commit()
        db.refresh(product)
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(409, "SKU already exists") from exc
    return product


@app.patch(f"{router_prefix}/products/{{product_id}}", response_model=ProductOut)
def update_product(product_id: int, data: ProductUpdate, db: Session = Depends(get_db), _: dict = Depends(require_user)):
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(404, "Product not found")
    changes = data.model_dump(exclude_unset=True)
    if changes.get("category_id") is not None and not db.get(Category, changes["category_id"]):
        raise HTTPException(404, "Category not found")
    for key, value in changes.items():
        setattr(product, key, value)
    try:
        db.commit()
        db.refresh(product)
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(409, "SKU already exists") from exc
    return product


@app.delete(f"{router_prefix}/products/{{product_id}}", status_code=204)
def delete_product(product_id: int, db: Session = Depends(get_db), _: dict = Depends(require_user)):
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(404, "Product not found")
    product.active = False
    db.commit()


@app.get(f"{router_prefix}/categories", response_model=list[CategoryOut])
def list_categories(db: Session = Depends(get_db)):
    return list(db.scalars(select(Category).order_by(Category.name)))


@app.post(f"{router_prefix}/recipes/generate", response_model=RecipeGenerateResponse)
async def generate_recipe_suggestions(data: RecipeGenerateRequest, db: Session = Depends(get_db)):
    products = CatalogRepository(db).list_products()
    product_names = [product.name for product in products if product.active]
    try:
        return await generate_recipes(
            data.prompt.strip(),
            product_names,
            os.getenv("OLLAMA_BASE_URL", "http://host.docker.internal:11434").rstrip("/"),
            os.getenv("OLLAMA_MODEL", "llama3.2"),
        )
    except RecipeProviderError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@app.post(f"{router_prefix}/categories", response_model=CategoryOut, status_code=201)
def create_category(data: CategoryCreate, db: Session = Depends(get_db), _: dict = Depends(require_user)):
    category = Category(**data.model_dump())
    db.add(category)
    try:
        db.commit()
        db.refresh(category)
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(409, "Category already exists") from exc
    return category


@app.patch(f"{router_prefix}/products/{{product_id}}/stock", response_model=ProductOut)
def update_stock(product_id: int, quantity: int = Query(ge=0), db: Session = Depends(get_db), _: dict = Depends(require_user)):
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(404, "Product not found")
    product.stock = quantity
    db.commit()
    db.refresh(product)
    return product


@app.post(f"{router_prefix}/seed", status_code=200)
def seed(db: Session = Depends(get_db), _: dict = Depends(require_user)):
    seed_catalog(db)
    return {"seeded": True, "products": len(CatalogRepository(db).list_products())}
