import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import type { Product } from '../data/catalog'
import { api, quietly } from '../lib/api'

export type CartItem = { product: Product; quantity: number }
type CartValue = { items: CartItem[]; count: number; subtotal: number; add: (product: Product) => void; setQuantity: (id: string, quantity: number) => void; clear: () => void }
const CartContext = createContext<CartValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    try { return JSON.parse(localStorage.getItem('groovy-cart') || localStorage.getItem('zepto-cart') || '[]') as CartItem[] } catch { return [] }
  })
  const update = (next: CartItem[]) => {
    setItems(next)
    localStorage.setItem('groovy-cart', JSON.stringify(next))
    void quietly(() => api.put('/cart', { items: next.map(({ product, quantity }) => ({ productId: product.id, quantity })) }))
  }
  const value = useMemo<CartValue>(() => ({
    items,
    count: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: items.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    add: product => {
      const found = items.find(item => item.product.id === product.id)
      update(found
        ? items.map(item => item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item)
        : [...items, { product, quantity: 1 }])
    },
    setQuantity: (id, quantity) => update(quantity < 1 ? items.filter(item => item.product.id !== id) : items.map(item => item.product.id === id ? { ...item, quantity } : item)),
    clear: () => update([]),
  }), [items])
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const value = useContext(CartContext)
  if (!value) throw new Error('useCart must be used within CartProvider')
  return value
}
