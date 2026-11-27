# Groovy Image Assets

The storefront uses locally stored, static JPEG photographs so product and category imagery does not depend on third-party image servers at runtime.

| Asset path | Use |
|---|---|
| `frontend/public/images/banners/groovy-market.jpg` | Homepage hero |
| `frontend/public/images/products/banana.jpg` | Bananas |
| `frontend/public/images/products/strawberry.jpg` | Strawberries and fruit category |
| `frontend/public/images/products/avocado.jpg` | Avocados |
| `frontend/public/images/products/tomato.jpg` | Tomatoes |
| `frontend/public/images/products/spinach.jpg` | Spinach and vegetable category |
| `frontend/public/images/products/milk.jpg` | Milk and dairy category |
| `frontend/public/images/products/eggs.jpg` | Eggs |
| `frontend/public/images/products/yogurt.jpg` | Yogurt |
| `frontend/public/images/products/bread.jpg` | Sourdough bread and bakery category |
| `frontend/public/images/products/chips.jpg` | Potato chips and snacks category |
| `frontend/public/images/products/orange.jpg` | Oranges |
| `frontend/public/images/products/coffee.jpg` | Coffee and beverage category |
| `frontend/public/images/categories/personal.jpg` | Personal care category |
| `frontend/public/images/categories/household.jpg` | Household category |

Image paths and product-to-image matching are centralized in `frontend/src/data/catalog.ts`. Keep those references aligned when adding or replacing assets. Product cards use a static icon fallback if an image cannot be loaded.
