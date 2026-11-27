import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Bell, Check, ChevronRight, Clock3, CreditCard, Heart, Leaf, MapPin, Minus, Plus, ShieldCheck, Sparkles, Star, Truck } from 'lucide-react'
import { categories, images, type Product } from '../data/catalog'
import { api, quietly } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useNotifications } from '../context/NotificationContext'
import { EmptyState, Image, ProductGrid, SectionTitle } from '../components/Storefront'

const money = (value: number) => `Rs. ${value.toLocaleString('en-IN')}`
const deliveryFee = 25
const storedOrders = () => {
  try { return JSON.parse(localStorage.getItem('groovy-orders') || localStorage.getItem('zepto-orders') || '[]') as Order[] } catch { return [] }
}
type Order = { id: string; createdAt: string; status: string; total: number; items: { product: Product; quantity: number }[]; address: string; payment: string }

const orderSteps = [
  { title: 'Order confirmed', detail: 'We have received your order.' },
  { title: 'Order packed', detail: 'Your groceries are being packed.' },
  { title: 'Out for delivery', detail: 'Your delivery partner is on the way.' },
  { title: 'Delivered', detail: 'Your order has arrived. Enjoy!' },
]

function orderStage(status: string) {
  const normalized = status.toLowerCase().replace(/_/g, ' ')
  if (normalized === 'delivered') return 3
  if (normalized === 'out for delivery') return 2
  if (normalized === 'preparing' || normalized === 'packed') return 1
  return 0
}

function OrderProgress({ status }: { status: string }) {
  const currentStage = orderStage(status)
  return (
    <ol aria-label="Order progress" className="space-y-0">
      {orderSteps.map((step, index) => {
        const complete = index <= currentStage
        const current = index === currentStage
        return (
          <li key={step.title} aria-current={current ? 'step' : undefined} className="flex min-h-[76px] gap-4">
            <span className="relative flex w-9 shrink-0 justify-center">
              <span className={`z-10 flex h-9 w-9 items-center justify-center rounded-full text-xs font-extrabold ${complete ? 'bg-brand text-white' : 'border border-[#e5dfe6] bg-white text-muted'}`}>
                {complete ? <Check size={16} strokeWidth={3} /> : index + 1}
              </span>
              {index < orderSteps.length - 1 && <span className={`absolute left-1/2 top-9 h-[calc(100%-12px)] w-px -translate-x-1/2 ${index < currentStage ? 'bg-brand' : 'bg-[#eee2d8]'}`} />}
            </span>
            <span className="pb-5">
              <span className={`block text-sm font-extrabold ${current ? 'text-brand' : complete ? 'text-ink' : 'text-muted'}`}>{step.title}</span>
              <span className="mt-1 block text-xs text-muted">{step.detail}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

export function HomePage({ products, loading, apiMessage }: { products: Product[]; loading: boolean; apiMessage: string }) {
  const featured = products.slice(0, 5)
  return (
    <main className="mx-auto max-w-[1320px] px-4 pb-8 pt-5 sm:px-7 sm:pt-8 lg:px-10">
      {apiMessage && <div className="mb-4 rounded-xl border border-[#f1e7d2] bg-[#fffaf0] px-4 py-3 text-xs text-[#745622]"><span className="font-bold">Fresh from the neighborhood.</span> {apiMessage}</div>}
      <section className="hero-panel relative overflow-hidden rounded-[26px] border border-[#f2d9ce] bg-[#fff0e8] text-ink sm:rounded-[34px]">
        <div className="relative z-10 max-w-[560px] px-6 py-10 sm:px-12 sm:py-14 lg:px-[72px] lg:py-[66px]">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.15em] text-brand"><Sparkles size={12} /> Your neighborhood, on the way</div>
          <h1 className="mt-5 max-w-[500px] text-[38px] font-black leading-[1.05] tracking-[-1.8px] sm:text-[54px]">A little more <span className="text-brand">fresh.</span><br />A lot less waiting.</h1>
          <p className="mt-4 max-w-[380px] text-sm leading-6 text-[#766861] sm:text-base">Everyday groceries and happy little cravings, delivered to your door in minutes.</p>
          <Link to="/categories" className="mt-7 inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-extrabold text-white transition hover:-translate-y-0.5 hover:bg-[#b93e38] hover:shadow-lg">Start shopping <ArrowRight size={16} /></Link>
        </div>
        <div className="hero-art" aria-hidden="true"><div className="hero-sun" /><div className="hero-photo"><Image src={images.hero} alt="" className="h-full w-full rounded-full object-cover" /></div><div className="hero-card"><span>FAST</span><div><b>Delivered in</b><strong>10 minutes</strong></div></div></div>
        <div className="absolute -bottom-12 right-[36%] h-28 w-28 rounded-full border border-white/10 sm:right-[39%]" />
      </section>

      <section className="mt-10 sm:mt-14">
        <SectionTitle title="Shop by category" subtitle="All the good stuff, just a tap away" link="/categories" />
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-4 sm:gap-4 lg:grid-cols-8">
          {categories.map(category => <Link key={category.id} to={`/category/${category.id}`} className="category-tile group rounded-2xl p-2 text-center transition hover:-translate-y-1 hover:shadow-soft sm:p-3">
            <div className="mx-auto flex aspect-square max-w-[106px] items-center justify-center overflow-hidden rounded-[18px]" style={{ backgroundColor: category.color }}><Image src={category.image} alt={category.name} className="h-full w-full object-cover mix-blend-multiply transition group-hover:scale-105" /></div>
            <span className="mt-2 block text-[10px] font-bold text-ink sm:text-xs">{category.name}</span>
          </Link>)}
        </div>
      </section>

      <section className="mt-11 sm:mt-14">
        <div className="mb-5 flex items-center justify-between"><SectionTitle title="Good things, picked for you" subtitle="A few customer favorites to get you going" link="/categories" /></div>
        {loading ? <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">{Array.from({ length: 5 }, (_, i) => <div key={i} className="h-[250px] animate-pulse rounded-2xl bg-[#fff7ef]" />)}</div> : <ProductGrid items={featured} />}
      </section>

      <section className="mt-11 overflow-hidden rounded-3xl border border-[#f2d9ce] bg-gradient-to-r from-[#fff0e8] to-[#fffaf5] p-6 sm:mt-14 sm:flex sm:items-center sm:justify-between sm:px-9 sm:py-7">
        <div><p className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[.16em] text-brand"><Sparkles size={13} /> Meet your kitchen sidekick</p><h2 className="mt-2 text-2xl font-black tracking-[-.6px] text-ink">What should we cook today?</h2><p className="mt-1 max-w-xl text-sm text-muted">Tell Groovy what's in your fridge. Get recipe ideas and add the ingredients straight to your basket.</p></div>
        <Link to="/recipe-assistant" className="mt-5 inline-flex shrink-0 items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-extrabold text-white transition hover:bg-[#b93e38] sm:mt-0">Open recipe assistant <ArrowRight size={15} /></Link>
      </section>

      <section className="mt-11 grid gap-4 sm:mt-14 sm:grid-cols-3">
        {[[<Truck size={23} />, 'Quick to your door', 'A little magic, a lot less waiting.'], [<Leaf size={23} />, 'Freshness first', 'Handpicked daily from trusted growers.'], [<Heart size={23} />, 'Good days, guaranteed', "Not right? We'll make it right."]].map(([icon, title, copy]) => <div key={String(title)} className="flex items-start gap-3 rounded-2xl bg-[#fff5ee] p-4 sm:p-5"><span className="text-brand">{icon}</span><div><p className="text-sm font-extrabold text-ink">{title}</p><p className="mt-1 text-xs leading-5 text-muted">{copy}</p></div></div>)}
      </section>
    </main>
  )
}

export function CategoriesPage() {
  return <main className="page-wrap"><PageHeading eyebrow="Find your favorites" title="All the good stuff" subtitle="Browse a little, stock up a lot." /><Link to="/catalog" className="mb-5 flex items-center justify-between rounded-2xl bg-brand p-4 text-white transition hover:bg-[#b93e38]"><span><span className="block text-sm font-extrabold">Shop the whole store</span><span className="mt-1 block text-xs text-white/70">Browse every fresh pick in one place</span></span><ArrowRight size={18} /></Link><div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">{categories.map((category, index) => <Link key={category.id} to={`/category/${category.id}`} className="category-large group flex min-h-40 items-center justify-between overflow-hidden rounded-3xl p-5 transition hover:-translate-y-1 hover:shadow-soft" style={{ backgroundColor: category.color }}><div><span className="text-[11px] font-bold uppercase tracking-wider text-[#77717b]">0{index + 1}</span><p className="mt-2 max-w-32 text-lg font-black text-ink">{category.name}</p><span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-brand">Explore <ArrowRight size={13} /></span></div><Image src={category.image} alt={category.name} className="h-24 w-24 rounded-2xl object-cover transition group-hover:rotate-3 group-hover:scale-105 sm:h-32 sm:w-32" /></Link>)}</div></main>
}

export function CatalogPage({ products }: { products: Product[] }) {
  const [selected, setSelected] = useState('all')
  const visible = selected === 'all' ? products : products.filter(product => product.category.toLowerCase() === selected)
  return <main className="page-wrap"><PageHeading eyebrow="The whole store" title="Shop all groceries" subtitle="Fresh picks and daily essentials, all in one place." /><div className="mb-6 flex gap-2 overflow-x-auto pb-2"><button onClick={() => setSelected('all')} className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold ${selected === 'all' ? 'bg-brand text-white' : 'bg-[#fff5ee] text-brand'}`}>Everything</button>{categories.map(category => <button key={category.id} onClick={() => setSelected(category.id)} className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold ${selected === category.id ? 'bg-brand text-white' : 'bg-[#fff5ee] text-brand'}`}>{category.name}</button>)}</div><ProductGrid items={visible} /></main>
}

export function CategoryPage({ products }: { products: Product[] }) {
  const { categoryId = '' } = useParams()
  const category = categories.find(item => item.id === categoryId)
  const filtered = products.filter(product => product.category.toLowerCase() === categoryId)
  if (!category) return <EmptyState title="We couldn't find that aisle" body="That category might have moved. Browse all our fresh picks instead." cta="Browse categories" to="/categories" />
  return <main className="page-wrap"><Link to="/categories" className="mb-5 inline-flex items-center gap-1 text-xs font-bold text-muted hover:text-brand"><ArrowLeft size={14} /> All categories</Link><PageHeading eyebrow="Shop by category" title={category.name} subtitle={`The freshest ${category.name.toLowerCase()} picks, delivered in minutes.`} />{filtered.length ? <ProductGrid items={filtered} /> : <div className="rounded-2xl bg-[#fffaf5] p-8 text-center text-sm text-muted">We're restocking this aisle right now. Try another category.</div>}</main>
}

export function SearchPage({ products }: { products: Product[] }) {
  const [params] = useSearchParams()
  const term = params.get('q')?.trim() ?? ''
  const results = useMemo(() => term ? products.filter(p => `${p.name} ${p.description} ${p.category}`.toLowerCase().includes(term.toLowerCase())) : [], [products, term])
  return <main className="page-wrap"><PageHeading eyebrow="Search the store" title={term ? `Results for "${term}"` : 'What are you looking for?'} subtitle={term ? `${results.length} ${results.length === 1 ? 'good find' : 'good finds'} waiting for you.` : 'Try searching for milk, fruit, snacks and more.'} />{term ? results.length ? <ProductGrid items={results} /> : <EmptyState title="No matches this time" body="Try a different search, or browse all of our categories." cta="Browse categories" to="/categories" /> : <div className="flex flex-wrap gap-2">{['Banana', 'Milk', 'Fresh vegetables', 'Snacks', 'Bread'].map(q => <Link key={q} to={`/search?q=${encodeURIComponent(q)}`} className="rounded-full bg-[#fff5ee] px-4 py-2 text-sm font-semibold text-brand hover:bg-[#fff0e8]">{q}</Link>)}</div>}</main>
}

export function ProductPage({ products }: { products: Product[] }) {
  const { productId } = useParams()
  const product = products.find(item => item.id === productId)
  const { add } = useCart()
  const [added, setAdded] = useState(false)
  if (!product) return <EmptyState title="This one's out of stock" body="The product may have sold out. Take a look at what's fresh today." cta="Keep shopping" to="/categories" />
  return <main className="page-wrap"><Link to={`/category/${product.category}`} className="mb-5 inline-flex items-center gap-1 text-xs font-bold text-muted hover:text-brand"><ArrowLeft size={14} /> {categories.find(c => c.id === product.category)?.name ?? 'Back to shop'}</Link><div className="grid gap-8 md:grid-cols-2 md:gap-12"><div className="relative overflow-hidden rounded-[26px] bg-[#fff8f1]"><Image src={product.image} alt={product.name} className="aspect-square w-full object-cover" />{product.badge && <span className="absolute left-4 top-4 rounded-lg bg-white px-3 py-1.5 text-xs font-extrabold text-brand shadow">{product.badge}</span>}</div><div className="flex flex-col justify-center py-2"><span className="text-xs font-bold uppercase tracking-[.15em] text-brand">{categories.find(c => c.id === product.category)?.name}</span><h1 className="mt-3 text-3xl font-black tracking-[-1px] text-ink sm:text-4xl">{product.name}</h1><p className="mt-2 text-sm text-muted">{product.unit}</p><div className="mt-4 flex items-center gap-2"><span className="flex items-center gap-1 rounded-md bg-[#eef8e9] px-2 py-1 text-xs font-bold text-[#3e7d35]"><Star size={13} fill="currentColor" /> {product.rating}</span><span className="text-xs text-muted">Freshness you can trust</span></div><p className="mt-6 max-w-lg text-sm leading-7 text-[#68616c]">{product.description}</p><div className="mt-6 flex items-baseline gap-3"><span className="text-2xl font-black text-ink">{money(product.price)}</span>{product.originalPrice && <><span className="text-sm text-muted line-through">{money(product.originalPrice)}</span><span className="text-xs font-bold text-[#438243]">Save {money(product.originalPrice - product.price)}</span></>}</div><div className="mt-7 flex flex-wrap items-center gap-3"><button onClick={() => { add(product); setAdded(true) }} className="rounded-xl bg-brand px-7 py-3.5 text-sm font-extrabold text-white transition hover:bg-[#b93e38]">{added ? 'Added to cart OK' : 'Add to cart'}</button><span className="flex items-center gap-1.5 text-xs font-semibold text-muted"><Clock3 size={15} /> At your door in {product.eta}</span></div><div className="mt-8 grid max-w-md grid-cols-2 gap-3 border-t border-[#f1e4dc] pt-5"><div className="flex gap-2 text-xs text-muted"><ShieldCheck size={17} className="text-brand" /> Quality checked</div><div className="flex gap-2 text-xs text-muted"><Truck size={17} className="text-brand" /> Fast delivery</div></div></div></div></main>
}

function PageHeading({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle: string }) {
  return <div className="mb-7"><p className="text-[10px] font-extrabold uppercase tracking-[.17em] text-brand">{eyebrow}</p><h1 className="mt-2 text-3xl font-black tracking-[-1px] text-ink sm:text-[38px]">{title}</h1><p className="mt-2 text-sm text-muted">{subtitle}</p></div>
}

export function CartPage() {
  const { items, subtotal, setQuantity } = useCart()
  if (!items.length) return <main className="page-wrap"><EmptyState title="Your basket is taking a breather" body="Fill it with fresh finds and everyday favorites. We'll bring them right to you." cta="Start shopping" to="/categories" /></main>
  const total = subtotal + (subtotal >= 299 ? 0 : deliveryFee)
  return <main className="page-wrap"><PageHeading eyebrow="Your basket" title="A good little haul" subtitle={`${items.reduce((sum, item) => sum + item.quantity, 0)} items  -  delivered in minutes`} /><div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]"><div className="divide-y divide-[#f1e4dc] rounded-2xl border border-[#eee2d8] bg-white px-4 sm:px-6">{items.map(({ product, quantity }) => <div key={product.id} className="flex items-center gap-4 py-4"><Link to={`/product/${product.id}`} className="h-[76px] w-[76px] shrink-0 overflow-hidden rounded-xl bg-[#fff4ec]"><Image src={product.image} alt={product.name} className="h-full w-full object-cover" /></Link><div className="min-w-0 flex-1"><Link to={`/product/${product.id}`} className="line-clamp-1 text-sm font-bold text-ink hover:text-brand">{product.name}</Link><p className="mt-1 text-xs text-muted">{product.unit}</p><p className="mt-2 text-sm font-extrabold">{money(product.price * quantity)}</p></div><div className="flex items-center gap-3 rounded-lg border border-[#efd8cc] px-2 py-1.5"><button onClick={() => setQuantity(product.id, quantity - 1)} aria-label={`Remove one ${product.name}`}><Minus size={14} /></button><span className="min-w-4 text-center text-xs font-bold">{quantity}</span><button onClick={() => setQuantity(product.id, quantity + 1)} aria-label={`Add one ${product.name}`}><Plus size={14} /></button></div></div>)}</div><OrderSummary subtotal={subtotal} total={total} action={<Link to="/checkout" className="block rounded-xl bg-brand py-3.5 text-center text-sm font-extrabold text-white hover:bg-[#b93e38]">Continue to checkout <ArrowRight size={15} className="ml-1 inline" /></Link>} /></div></main>
}

function OrderSummary({ subtotal, total, action }: { subtotal: number; total: number; action: React.ReactNode }) {
  return <aside className="rounded-2xl border border-[#eee2d8] bg-white p-5"><h2 className="text-base font-extrabold text-ink">Bill details</h2><div className="mt-4 space-y-3 text-sm"><div className="flex justify-between text-muted"><span>Item total</span><span>{money(subtotal)}</span></div><div className="flex justify-between text-muted"><span>Delivery fee</span><span>{subtotal >= 299 ? <span className="font-bold text-[#428443]">FREE</span> : money(deliveryFee)}</span></div>{subtotal < 299 && <p className="rounded-lg bg-[#fff5ee] px-3 py-2 text-[11px] leading-5 text-brand">Add {money(299 - subtotal)} more for free delivery.</p>}<div className="flex justify-between border-t border-dashed border-[#eee2d8] pt-3 font-extrabold text-ink"><span>To pay</span><span>{money(total)}</span></div></div><div className="mt-5">{action}</div><p className="mt-3 text-center text-[10px] text-muted">Inclusive of all taxes  -  Secure checkout</p></aside>
}

export function CheckoutPage() {
  const { items, subtotal, clear } = useCart()
  const { addNotice } = useNotifications()
  const navigate = useNavigate()
  const [address, setAddress] = useState('')
  const [payment, setPayment] = useState('UPI')
  const [error, setError] = useState('')
  const [placing, setPlacing] = useState(false)
  if (!items.length) return <main className="page-wrap"><EmptyState title="Nothing to check out" body="Your cart is empty. Add a few favorites and come back." cta="Browse groceries" to="/categories" /></main>
  const total = subtotal + (subtotal >= 299 ? 0 : deliveryFee)
  const placeOrder = async (event: FormEvent) => {
    event.preventDefault()
    if (address.trim().length < 8) { setError('Please enter a complete delivery address.'); return }
    setError('')
    setPlacing(true)
    const newOrder: Order = { id: `ZP${Date.now().toString().slice(-8)}`, createdAt: new Date().toISOString(), status: 'Confirmed', total, items, address: address.trim(), payment }
    const response = await quietly(() => api.post('/orders', { items: items.map(item => ({ productId: item.product.id, quantity: item.quantity })), address: newOrder.address, paymentMethod: payment, total }))
    const serverId = (response as { data?: { id?: string; orderId?: string } } | undefined)?.data
    if (serverId?.id || serverId?.orderId) newOrder.id = String(serverId.id ?? serverId.orderId)
    void quietly(() => api.post('/payments', { orderId: newOrder.id, method: payment, amount: total }))
    localStorage.setItem('groovy-orders', JSON.stringify([newOrder, ...storedOrders()]))
    clear()
    addNotice('Order confirmed!', `Your order ${newOrder.id} is being prepared.`)
    setPlacing(false)
    navigate(`/track-order/${newOrder.id}`)
  }
  return <main className="page-wrap"><PageHeading eyebrow="Almost there" title="Checkout" subtitle="Just a couple more details and these goodies are yours." /><form onSubmit={placeOrder} className="grid items-start gap-6 lg:grid-cols-[1fr_360px]"><div className="space-y-5"><section className="rounded-2xl border border-[#eee2d8] p-5 sm:p-6"><h2 className="flex items-center gap-2 font-extrabold"><MapPin size={18} className="text-brand" /> Delivery address</h2><textarea value={address} onChange={event => setAddress(event.target.value)} rows={3} placeholder="Flat / house no., street, landmark, area..." className="mt-4 w-full resize-y rounded-xl border border-[#eee2d8] p-3 text-sm outline-none focus:border-brand focus:ring-4 focus:ring-brand/5" /><button type="button" onClick={() => setAddress('Apartment 24, 2nd Cross, Indiranagar, Bengaluru, Karnataka 560038')} className="mt-2 text-xs font-bold text-brand hover:underline">Use my saved home address</button></section><section className="rounded-2xl border border-[#eee2d8] p-5 sm:p-6"><h2 className="flex items-center gap-2 font-extrabold"><CreditCard size={18} className="text-brand" /> Payment method</h2><div className="mt-4 grid gap-2 sm:grid-cols-3">{['UPI', 'Card', 'Cash on delivery'].map(method => <button key={method} type="button" onClick={() => setPayment(method)} className={`rounded-xl border px-3 py-3 text-left text-xs font-bold ${payment === method ? 'border-brand bg-[#fff5ee] text-brand' : 'border-[#f1e4dc] text-ink hover:border-brand/40'}`}><span className={`mr-2 inline-flex h-4 w-4 items-center justify-center rounded-full border ${payment === method ? 'border-brand bg-brand text-white' : 'border-[#cfc6d1]'}`}>{payment === method && <Check size={11} />}</span>{method}</button>)}</div></section>{error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}</div><OrderSummary subtotal={subtotal} total={total} action={<button disabled={placing} type="submit" className="w-full rounded-xl bg-brand py-3.5 text-sm font-extrabold text-white hover:bg-[#b93e38] disabled:opacity-60">{placing ? 'Placing your order...' : `Place order  -  ${money(total)}`}</button>} /></form></main>
}

export function ConfirmationPage() {
  const { orderId } = useParams()
  const order = storedOrders().find(item => item.id === orderId)
  if (!order) return <main className="page-wrap"><EmptyState title="Order not found" body="We couldn't find that order on this device. Check your order history for your latest updates." cta="View orders" to="/orders" /></main>
  return <main className="page-wrap"><PageHeading eyebrow="Order confirmed" title="Good things are on the way." subtitle="Your order is confirmed. Follow each step as it makes its way to you." /><div className="mx-auto grid max-w-4xl gap-5 md:grid-cols-[1fr_320px]"><section className="rounded-2xl border border-[#eee2d8] bg-white p-5 sm:p-6"><h2 className="mb-5 text-base font-extrabold text-ink">Delivery progress</h2><OrderProgress status={order.status} /></section><aside className="rounded-2xl border border-[#eee2d8] bg-white p-5"><h2 className="font-extrabold">Order details</h2><p className="mt-3 flex justify-between text-xs text-muted"><span>Order ID</span><span className="font-bold text-ink">{order.id}</span></p><p className="mt-3 flex justify-between gap-3 text-xs text-muted"><span>Delivery to</span><span className="text-right font-semibold text-ink">{order.address}</span></p><p className="mt-3 flex justify-between text-xs text-muted"><span>Total</span><span className="font-bold text-ink">{money(order.total)}</span></p><div className="mt-4 border-t border-[#f1e4dc] pt-4"><p className="text-xs font-bold text-ink">Items in this order</p>{order.items.map(({ product, quantity }) => <p key={product.id} className="mt-2 flex justify-between gap-2 text-xs text-muted"><span>{product.name} x {quantity}</span><span>{money(product.price * quantity)}</span></p>)}</div></aside></div><div className="mx-auto mt-5 flex max-w-4xl flex-wrap gap-3"><Link to="/orders" className="rounded-xl border border-[#f0c9bd] px-5 py-3 text-sm font-bold text-brand hover:bg-[#fff5ee]">View all orders</Link><Link to="/" className="rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white hover:bg-[#b93e38]">Continue shopping</Link></div></main>
}

export function OrdersPage() {
  const orders = storedOrders()
  if (!orders.length) return <main className="page-wrap"><PageHeading eyebrow="Your account" title="Your orders" subtitle="All your good little hauls, in one place." /><EmptyState title="Your order history is clear" body="Your first order is just a few fresh finds away." cta="Start shopping" to="/categories" /></main>
  return <main className="page-wrap"><PageHeading eyebrow="Your account" title="Your orders" subtitle="All your good little hauls, in one place." /><div className="space-y-4">{orders.map(order => <article key={order.id} className="rounded-2xl border border-[#eee2d8] p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-sm font-extrabold text-ink">Order {order.id}</p><p className="mt-1 text-xs text-muted">{new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</p></div><span className="rounded-full bg-[#eef8e9] px-3 py-1 text-[10px] font-bold text-[#438243]">{order.status}</span></div><div className="mt-4 flex items-center justify-between border-t border-[#f1e4dc] pt-4"><p className="text-xs text-muted">{order.items.reduce((sum, item) => sum + item.quantity, 0)} items  -  <b className="text-ink">{money(order.total)}</b></p><Link to={`/track-order/${order.id}`} className="flex items-center gap-1 text-xs font-bold text-brand">Track order <ChevronRight size={14} /></Link></div></article>)}</div></main>
}

export function TrackingPage() {
  const { orderId } = useParams()
  const order = storedOrders().find(item => item.id === orderId)
  if (!order) return <main className="page-wrap"><EmptyState title="No order found" body="We couldn't find that order on this device. Check your order history for your latest updates." cta="View orders" to="/orders" /></main>
  return <main className="page-wrap"><PageHeading eyebrow={`Order ${order.id}`} title={orderSteps[orderStage(order.status)].title} subtitle="Your order progress, from confirmation to delivery." /><div className="grid gap-5 md:grid-cols-[1fr_320px]"><section className="rounded-2xl border border-[#eee2d8] bg-white p-5 sm:p-6"><div className="mb-6 rounded-xl bg-[#fffaf5] p-4"><p className="flex items-center gap-2 text-sm font-extrabold text-brand"><Clock3 size={17} /> Arriving in 8 to 12 minutes</p><p className="mt-1 text-xs text-muted">A little speed, a lot of care.</p></div><OrderProgress status={order.status} /></section><aside className="rounded-2xl border border-[#eee2d8] bg-white p-5"><h2 className="font-extrabold">Delivery details</h2><p className="mt-3 flex gap-2 text-xs leading-5 text-muted"><MapPin size={15} className="mt-0.5 shrink-0 text-brand" />{order.address}</p><div className="mt-4 border-t border-[#f1e4dc] pt-4"><p className="text-xs font-bold text-ink">Items in this order</p>{order.items.map(({ product, quantity }) => <p key={product.id} className="mt-2 flex justify-between text-xs text-muted"><span>{product.name} x {quantity}</span><span>{money(product.price * quantity)}</span></p>)}</div><p className="mt-4 flex justify-between border-t border-[#f1e4dc] pt-4 text-xs text-muted"><span>Order total</span><span className="font-bold text-ink">{money(order.total)}</span></p></aside></div><Link to="/orders" className="mt-5 inline-flex items-center gap-1 text-sm font-bold text-brand hover:underline"><ArrowLeft size={14} /> Back to orders</Link></main>
}

export function LoginPage({ register = false }: { register?: boolean }) {
  const { login, register: signUp, user } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  if (user) return <main className="page-wrap"><EmptyState title={`Hey, ${user.name}!`} body="You're already signed in. Your next grocery run is just a tap away." cta="Go to my profile" to="/profile" /></main>
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const success = register ? signUp(name, email, password) : login(email, password)
    if (!success) { setError(register ? 'Please add your name, a valid email, and a password of at least 4 characters.' : 'Enter an email and a password of at least 4 characters.'); return }
    navigate('/profile')
  }
  return <main className="page-wrap"><div className="mx-auto max-w-md rounded-3xl border border-[#f1e4dc] bg-white p-6 shadow-soft sm:p-8"><span className="brand-mark">g</span><p className="mt-5 text-[10px] font-extrabold uppercase tracking-[.18em] text-brand">{register ? 'Join the good days' : 'Welcome back'}</p><h1 className="mt-2 text-3xl font-black text-ink">{register ? 'Create your account' : 'Welcome back'}</h1><p className="mt-2 text-sm text-muted">{register ? 'Fresh picks are better when they are yours.' : 'Your next delivery is only a few taps away.'}</p><form onSubmit={submit} className="mt-6 space-y-4">{register && <label className="form-label">Your name<input required value={name} onChange={event => setName(event.target.value)} placeholder="e.g. Alex Morgan" className="form-input" /></label>}<label className="form-label">Email address<input required type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" className="form-input" /></label><label className="form-label">Password<input required minLength={4} type="password" value={password} onChange={event => setPassword(event.target.value)} placeholder="At least 4 characters" className="form-input" /></label>{error && <p role="alert" className="text-xs text-red-600">{error}</p>}<button type="submit" className="w-full rounded-xl bg-brand py-3.5 text-sm font-extrabold text-white hover:bg-[#b93e38]">{register ? 'Create account' : 'Sign in'}</button></form><p className="mt-5 text-center text-xs text-muted">{register ? 'Already have an account?' : 'New around here?'} <Link className="font-bold text-brand hover:underline" to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create an account'}</Link></p></div></main>
}

export function ProfilePage() {
  const { user, logout, updateProfile } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState(user?.name ?? '')
  const [phone, setPhone] = useState(user?.phone ?? '')
  const [saved, setSaved] = useState(false)
  if (!user) return <main className="page-wrap"><EmptyState title="Your profile is waiting" body="Sign in to keep your details and order history close by." cta="Sign in" to="/login" /></main>
  const submit = (event: FormEvent) => { event.preventDefault(); updateProfile({ ...user, name: name.trim() || user.name, phone }); setSaved(true); setTimeout(() => setSaved(false), 2200) }
  return <main className="page-wrap"><PageHeading eyebrow="Your account" title={`Hello, ${user.name}`} subtitle="Your details, your way." /><div className="grid gap-5 md:grid-cols-[1fr_280px]"><form onSubmit={submit} className="rounded-2xl border border-[#eee2d8] p-5 sm:p-6"><h2 className="font-extrabold">Personal details</h2><label className="form-label mt-5">Full name<input value={name} onChange={event => setName(event.target.value)} className="form-input" /></label><label className="form-label mt-4">Email address<input disabled value={user.email} className="form-input disabled:bg-[#fffaf5]" /></label><label className="form-label mt-4">Phone number<input type="tel" value={phone} onChange={event => setPhone(event.target.value)} placeholder="Add your phone number" className="form-input" /></label><button className="mt-5 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white hover:bg-[#b93e38]">{saved ? 'Changes saved OK' : 'Save changes'}</button></form><aside className="rounded-2xl border border-[#eee2d8] p-5"><h2 className="font-extrabold">Quick links</h2><Link to="/orders" className="mt-4 flex items-center justify-between border-b border-[#eee2d8] py-3 text-sm font-semibold text-ink">Order history <ChevronRight size={16} className="text-muted" /></Link><Link to="/notifications" className="flex items-center justify-between border-b border-[#eee2d8] py-3 text-sm font-semibold text-ink">Notifications <ChevronRight size={16} className="text-muted" /></Link><button onClick={() => { logout(); navigate('/') }} className="mt-5 text-sm font-bold text-[#bb4c52] hover:underline">Sign out</button></aside></div></main>
}

export function NotificationsPage() {
  const { notices, markRead } = useNotifications()
  if (!notices.length) return <main className="page-wrap"><PageHeading eyebrow="Stay in the loop" title="Notifications" subtitle="Order updates and little notes from us." /><EmptyState title="All caught up" body="When something good happens with your order, you'll find it here." cta="Explore the store" to="/categories" /></main>
  return <main className="page-wrap"><PageHeading eyebrow="Stay in the loop" title="Notifications" subtitle="Order updates and little notes from us." /><div className="space-y-3">{notices.map(notice => <article key={notice.id} onClick={() => markRead(notice.id)} className={`flex cursor-pointer gap-4 rounded-2xl border p-4 transition hover:border-brand/30 ${notice.read ? 'border-[#eee2d8] bg-white' : 'border-[#f4d8cc] bg-[#fff8f1]'}`}><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#fff0e8] text-brand"><Bell size={18} /></span><div className="flex-1"><p className="text-sm font-extrabold text-ink">{notice.title}</p><p className="mt-1 text-xs leading-5 text-muted">{notice.body}</p><p className="mt-2 text-[10px] text-[#9b939e]">{notice.time}</p></div>{!notice.read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand" />}</article>)}</div></main>
}
