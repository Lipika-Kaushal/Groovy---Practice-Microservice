import { useEffect, useState } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { CartProvider } from './context/CartContext'
import { AuthProvider } from './context/AuthContext'
import { NotificationProvider } from './context/NotificationContext'
import { Footer, Header } from './components/Storefront'
import { products as fallbackProducts, type Product } from './data/catalog'
import { loadCatalog } from './lib/api'
import { RecipeAssistantPage } from './pages/RecipeAssistantPage'
import {
  CartPage, CatalogPage, CategoriesPage, CategoryPage, CheckoutPage, ConfirmationPage, HomePage,
  LoginPage, NotificationsPage, OrdersPage, ProductPage, ProfilePage, SearchPage, TrackingPage,
} from './pages/Pages'

function StoreRoutes() {
  const [products, setProducts] = useState<Product[]>(fallbackProducts)
  const [loading, setLoading] = useState(true)
  const [apiMessage, setApiMessage] = useState('')

  useEffect(() => {
    let active = true
    loadCatalog()
      .then(data => { if (active && data.length) { setProducts(data); setApiMessage('') } })
      .catch(() => { if (active) setApiMessage('Showing our sample catalog while the live catalog connects.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  return <div className="min-h-screen bg-[#fffaf5] text-ink">
    <Header />
    <Routes>
      <Route path="/" element={<HomePage products={products} loading={loading} apiMessage={apiMessage} />} />
      <Route path="/categories" element={<CategoriesPage />} />
      <Route path="/catalog" element={<CatalogPage products={products} />} />
      <Route path="/category/:categoryId" element={<CategoryPage products={products} />} />
      <Route path="/search" element={<SearchPage products={products} />} />
      <Route path="/recipe-assistant" element={<RecipeAssistantPage products={products} />} />
      <Route path="/product/:productId" element={<ProductPage products={products} />} />
      <Route path="/cart" element={<CartPage />} />
      <Route path="/checkout" element={<CheckoutPage />} />
      <Route path="/order-confirmation/:orderId" element={<ConfirmationPage />} />
      <Route path="/orders" element={<OrdersPage />} />
      <Route path="/track-order/:orderId" element={<TrackingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<LoginPage register />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/notifications" element={<NotificationsPage />} />
      <Route path="*" element={<main className="page-wrap text-center"><h1 className="text-3xl font-black">Well, that's a little lost.</h1><p className="mt-2 text-sm text-muted">Let's get you back to the good stuff.</p><a className="mt-5 inline-block rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white" href="/">Back home</a></main>} />
    </Routes>
    <Footer />
  </div>
}

export default function App() {
  return <BrowserRouter><AuthProvider><CartProvider><NotificationProvider><StoreRoutes /></NotificationProvider></CartProvider></AuthProvider></BrowserRouter>
}
