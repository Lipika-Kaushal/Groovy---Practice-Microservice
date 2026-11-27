from decimal import Decimal
from pydantic import BaseModel, ConfigDict, Field, field_validator


class CategoryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: str | None = None


class CategoryOut(CategoryCreate):
    model_config = ConfigDict(from_attributes=True)
    id: int


class ProductCreate(BaseModel):
    sku: str = Field(min_length=1, max_length=80)
    name: str = Field(min_length=1, max_length=200)
    description: str | None = None
    price: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    stock: int = Field(default=0, ge=0)
    category_id: int | None = None
    active: bool = True


class ProductUpdate(BaseModel):
    sku: str | None = Field(default=None, min_length=1, max_length=80)
    name: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = None
    price: Decimal | None = Field(default=None, gt=0, max_digits=10, decimal_places=2)
    stock: int | None = Field(default=None, ge=0)
    category_id: int | None = None
    active: bool | None = None


class ProductOut(ProductCreate):
    model_config = ConfigDict(from_attributes=True)
    id: int
    category_name: str | None = None


class RecipeGenerateRequest(BaseModel):
    prompt: str = Field(min_length=3, max_length=500)

    @field_validator("prompt")
    @classmethod
    def normalize_prompt(cls, value: str) -> str:
        normalized = value.strip()
        if len(normalized) < 3:
            raise ValueError("Prompt must contain at least 3 non-whitespace characters")
        return normalized


class RecipeIngredient(BaseModel):
    label: str = Field(min_length=1, max_length=120)
    quantity: str = Field(min_length=1, max_length=80)
    product_name: str | None = None


class GeneratedRecipe(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    description: str = Field(min_length=1, max_length=300)
    time: str = Field(min_length=1, max_length=40)
    tags: list[str] = Field(max_length=8)
    ingredients: list[RecipeIngredient] = Field(min_length=1, max_length=15)
    steps: list[str] = Field(min_length=1, max_length=12)


class RecipeGenerateResponse(BaseModel):
    recipes: list[GeneratedRecipe] = Field(min_length=1, max_length=3)
