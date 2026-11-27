export type Category = {
  id: string
  name: string
  color: string
  image: string
}

export type Product = {
  id: string
  name: string
  description: string
  category: string
  price: number
  originalPrice?: number
  unit: string
  image: string
  badge?: string
  rating: number
  eta: string
}

export const images = {
  hero: '/images/banners/groovy-market.jpg',
  categories: {
    fruits: '/images/products/strawberry.jpg',
    vegetables: '/images/products/spinach.jpg',
    dairy: '/images/products/milk.jpg',
    snacks: '/images/products/chips.jpg',
    bakery: '/images/products/bread.jpg',
    beverages: '/images/products/coffee.jpg',
    personal: '/images/categories/personal.jpg',
    household: '/images/categories/household.jpg',
  },
  products: {
    banana: '/images/products/banana.jpg',
    strawberry: '/images/products/strawberry.jpg',
    avocado: '/images/products/avocado.jpg',
    tomato: '/images/products/tomato.jpg',
    milk: '/images/products/milk.jpg',
    bread: '/images/products/bread.jpg',
    chips: '/images/products/chips.jpg',
    eggs: '/images/products/eggs.jpg',
    orange: '/images/products/orange.jpg',
    greens: '/images/products/spinach.jpg',
    yogurt: '/images/products/yogurt.jpg',
    coffee: '/images/products/coffee.jpg',
  },
}

export const categories: Category[] = [
  { id: 'fruits', name: 'Fruits', color: '#fff0e8', image: images.categories.fruits },
  { id: 'vegetables', name: 'Vegetables', color: '#f2f4e8', image: images.categories.vegetables },
  { id: 'dairy', name: 'Dairy & eggs', color: '#fff5e9', image: images.categories.dairy },
  { id: 'snacks', name: 'Snacks', color: '#fff2df', image: images.categories.snacks },
  { id: 'bakery', name: 'Bakery', color: '#fdf0e3', image: images.categories.bakery },
  { id: 'beverages', name: 'Beverages', color: '#f3f1e7', image: images.categories.beverages },
  { id: 'personal', name: 'Personal care', color: '#f9eeeb', image: images.categories.personal },
  { id: 'household', name: 'Household', color: '#f4f1e8', image: images.categories.household },
]

export const products: Product[] = [
  { id: 'banana', name: 'Robusta Banana', description: 'Naturally sweet, perfectly ripe bananas sourced fresh every morning.', category: 'fruits', price: 42, originalPrice: 55, unit: '6 pcs', image: images.products.banana, badge: '12 min', rating: 4.8, eta: '12 min' },
  { id: 'strawberry', name: 'Fresh Strawberries', description: 'Juicy, hand-picked strawberries packed with natural goodness.', category: 'fruits', price: 119, originalPrice: 149, unit: '200 g', image: images.products.strawberry, badge: 'Bestseller', rating: 4.7, eta: '12 min' },
  { id: 'avocado', name: 'Hass Avocado', description: 'Creamy, rich Hass avocados ready to brighten up your toast.', category: 'fruits', price: 89, unit: '1 pc', image: images.products.avocado, badge: 'Fresh', rating: 4.6, eta: '12 min' },
  { id: 'tomato', name: 'Hybrid Tomatoes', description: 'Farm-fresh, juicy tomatoes for your everyday cooking.', category: 'vegetables', price: 32, originalPrice: 40, unit: '500 g', image: images.products.tomato, rating: 4.5, eta: '10 min' },
  { id: 'greens', name: 'Baby Spinach', description: 'Tender, washed baby spinach leaves, ready to use.', category: 'vegetables', price: 49, unit: '150 g', image: images.products.greens, badge: 'Fresh pick', rating: 4.6, eta: '10 min' },
  { id: 'milk', name: 'Farm Fresh Toned Milk', description: 'A creamy, wholesome daily essential from local dairy farms.', category: 'dairy', price: 32, unit: '500 ml', image: images.products.milk, rating: 4.8, eta: '8 min' },
  { id: 'eggs', name: 'Classic White Eggs', description: 'Protein-packed farm eggs, carefully selected and delivered fresh.', category: 'dairy', price: 78, unit: '6 pcs', image: images.products.eggs, badge: 'Popular', rating: 4.7, eta: '8 min' },
  { id: 'yogurt', name: 'Greek Yogurt', description: 'Thick, creamy and full of protein. A feel-good snack any time.', category: 'dairy', price: 65, unit: '180 g', image: images.products.yogurt, rating: 4.6, eta: '8 min' },
  { id: 'bread', name: 'Sourdough Bread', description: 'Golden crust, soft center and slow-fermented flavor.', category: 'bakery', price: 89, originalPrice: 105, unit: '400 g', image: images.products.bread, badge: 'Freshly baked', rating: 4.9, eta: '15 min' },
  { id: 'chips', name: 'Sea Salt Potato Chips', description: 'Crunchy, golden potato chips with a little sprinkle of sea salt.', category: 'snacks', price: 35, unit: '52 g', image: images.products.chips, rating: 4.4, eta: '10 min' },
  { id: 'orange', name: 'Nagpur Oranges', description: 'Sweet and tangy oranges, bursting with vitamin C.', category: 'fruits', price: 75, unit: '500 g', image: images.products.orange, rating: 4.5, eta: '12 min' },
  { id: 'coffee', name: 'Cold Brew Coffee', description: 'Smooth, slow-steeped coffee for your afternoon pick-me-up.', category: 'beverages', price: 110, unit: '250 ml', image: images.products.coffee, badge: 'New', rating: 4.7, eta: '12 min' },
]

export function categoryForProduct(name: string, categoryName = '') {
  const text = `${name} ${categoryName}`.toLowerCase()
  if (/\b(banana|strawberr|avocado|orange|fruit|apple|mango)\b/.test(text)) return 'fruits'
  if (/\b(tomato|spinach|vegetable|greens|potato|onion)\b/.test(text)) return 'vegetables'
  if (/\b(milk|egg|yogurt|dairy|cheese|butter)\b/.test(text)) return 'dairy'
  if (/\b(bread|bakery|sourdough|loaf)\b/.test(text)) return 'bakery'
  if (/\b(chip|snack|munch|cracker|popcorn)\b/.test(text)) return 'snacks'
  if (/\b(coffee|juice|drink|beverage|water|tea)\b/.test(text)) return 'beverages'
  if (/\b(personal care|shampoo|soap|toothpaste)\b/.test(text)) return 'personal'
  if (/\b(household|cleaner|detergent|tissue)\b/.test(text)) return 'household'
  return categories.find(category => category.name.toLowerCase() === categoryName.toLowerCase())?.id ?? 'fruits'
}

export function imageForProduct(name: string, categoryName = '') {
  const normalized = name.toLowerCase()
  const imageRules: Array<[RegExp, string]> = [
    [/\bbanana/, images.products.banana],
    [/\bstrawberr/, images.products.strawberry],
    [/\bavocado/, images.products.avocado],
    [/\btomato/, images.products.tomato],
    [/\bspinach|\bgreens/, images.products.greens],
    [/\bmilk/, images.products.milk],
    [/\beggs?\b/, images.products.eggs],
    [/\byogurt/, images.products.yogurt],
    [/\bbread|\bsourdough|\bloaf/, images.products.bread],
    [/\bchips?|\bsnacks?/, images.products.chips],
    [/\boranges?/, images.products.orange],
    [/\bcoffee/, images.products.coffee],
  ]
  const matchedImage = imageRules.find(([pattern]) => pattern.test(normalized))?.[1]
  if (matchedImage) return matchedImage
  const knownProduct = products.find(product => normalized.includes(product.name.toLowerCase()) || product.name.toLowerCase().includes(normalized))
  if (knownProduct) return knownProduct.image
  const category = categoryForProduct(name, categoryName)
  return images.categories[category as keyof typeof images.categories] ?? images.products.banana
}
