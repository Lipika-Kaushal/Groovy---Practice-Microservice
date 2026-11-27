import axios from 'axios'
import { categoryForProduct, imageForProduct, products as curatedProducts, type Product } from '../data/catalog'

export const api = axios.create({
  baseURL: '/api/v1',
  timeout: 5000,
  headers: { 'Content-Type': 'application/json' },
})

export async function loadCatalog(): Promise<Product[]> {
  const [response, categoriesResponse] = await Promise.all([
    api.get('/catalog/products'),
    api.get('/catalog/categories'),
  ])
  const body = response.data
  const list = Array.isArray(body) ? body : body?.products ?? body?.content
  if (!Array.isArray(list)) throw new Error('Catalog response was not a product list')
  const categories = Array.isArray(categoriesResponse.data) ? categoriesResponse.data : []
  const categoryById = new Map(categories.map((category: Record<string, unknown>) => [Number(category.id), String(category.name ?? '')]))
  return list.map((item: Record<string, unknown>, index: number) => ({
    id: String(item.id ?? item.productId ?? index),
    name: String(item.name ?? item.title ?? 'Everyday essential'),
    description: String(item.description ?? ''),
    category: categoryForProduct(String(item.name ?? item.title ?? ''), String(item.category_name ?? item.category ?? categoryById.get(Number(item.category_id ?? item.categoryId)) ?? '')),
    price: Number(item.price ?? item.sellingPrice ?? 0),
    originalPrice: item.originalPrice ? Number(item.originalPrice) : undefined,
    unit: String(item.unit ?? item.quantity ?? curatedProducts.find(product => product.name.toLowerCase().split(' ').some(word => word.length > 3 && String(item.name ?? '').toLowerCase().includes(word)))?.unit ?? '1 pc'),
    image: imageForProduct(String(item.name ?? item.title ?? ''), String(item.category_name ?? item.category ?? categoryById.get(Number(item.category_id ?? item.categoryId)) ?? '')),
    badge: item.badge ? String(item.badge) : undefined,
    rating: Number(item.rating ?? 4.5),
    eta: String(item.eta ?? '12 min'),
  }))
}

export async function quietly<T>(request: () => Promise<T>): Promise<T | undefined> {
  try {
    return await request()
  } catch {
    return undefined
  }
}
