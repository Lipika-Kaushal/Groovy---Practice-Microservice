import { useState, type FormEvent } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { ArrowRight, Bell, ChefHat, ChevronDown, Clock3, ImageOff, MapPin, Menu, Search, ShoppingBasket, UserRound, X } from 'lucide-react'
import type { Product } from '../data/catalog'
import { useCart } from '../context/CartContext'
import { useNotifications } from '../context/NotificationContext'

export function Image({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false)
  return failed || !src
    ? <div className={`image-fallback ${className}`} role="img" aria-label={`${alt} image unavailable`}><ImageOff size={28} aria-hidden="true" /></div>
    : <img src={src} alt={alt} loading="lazy" className={className} onError={() => setFailed(true)} />
}

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const { count } = useCart()
  const { unread } = useNotifications()
  const submit = (event: FormEvent) => {
    event.preventDefault()
    navigate(`/search?q=${encodeURIComponent(query.trim())}`)
    setMenuOpen(false)
  }
  const links = [
    { to: '/categories', label: 'Shop by category' },
    { to: '/recipe-assistant', label: 'Recipe AI' },
    { to: '/orders', label: 'Your orders' },
    { to: '/notifications', label: 'Notifications' },
  ]
  return (
    <header className="sticky top-0 z-40 border-b border-[#f1e4dc] bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1320px] items-center gap-5 px-4 py-3 sm:px-7 lg:px-10">
        <button className="mr-1 rounded-xl p-2 text-ink lg:hidden" aria-label="Open menu" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={21} /> : <Menu size={21} />}</button>
        <Link to="/" className="flex shrink-0 items-center gap-2" aria-label="Groovy home">
          <span className="brand-mark">g</span><span className="text-[22px] font-black tracking-[-1.4px] text-brand">groovy</span>
        </Link>
        <button className="hidden shrink-0 items-center gap-2 rounded-xl bg-[#fff7ef] px-3 py-2.5 text-left sm:flex">
          <MapPin size={17} className="text-brand" />
          <span><span className="block text-[10px] font-bold uppercase tracking-[.08em] text-muted">Delivering to</span><span className="flex items-center gap-1 text-xs font-bold text-ink">Home  -  Indiranagar <ChevronDown size={13} /></span></span>
        </button>
        <form onSubmit={submit} className="relative min-w-0 flex-1">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9b939e]" />
          <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search for fruits, snacks, eggs..." className="h-11 w-full rounded-xl border border-[#f1e4dc] bg-[#fffaf5] pl-11 pr-4 text-sm outline-none transition focus:border-brand/40 focus:bg-white focus:ring-4 focus:ring-brand/5" aria-label="Search products" />
        </form>
        <nav className="hidden items-center gap-5 xl:flex">
          {links.map(link => <NavLink key={link.to} to={link.to} className={({ isActive }) => `text-[13px] font-semibold transition ${isActive ? 'text-brand' : 'text-[#625b65] hover:text-brand'}`}>{link.label}</NavLink>)}
        </nav>
        <Link to="/notifications" className="relative hidden rounded-xl p-2 text-ink hover:bg-[#fff5ee] sm:block" aria-label="Notifications"><Bell size={20} />{unread > 0 && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#f3684d]" />}</Link>
        <Link to="/profile" className="hidden rounded-xl p-2 text-ink hover:bg-[#fff5ee] sm:block" aria-label="Profile"><UserRound size={20} /></Link>
        <Link to="/cart" className="relative flex h-11 shrink-0 items-center gap-2 rounded-xl bg-brand px-3.5 text-white transition hover:bg-[#b93e38]" aria-label={`Cart, ${count} items`}><ShoppingBasket size={19} /><span className="hidden text-sm font-bold sm:inline">Cart</span>{count > 0 && <span className="flex h-[21px] min-w-[21px] items-center justify-center rounded-full bg-lime px-1 text-[11px] font-black text-brand">{count}</span>}</Link>
      </div>
      {menuOpen && <div className="border-t border-[#f1e4dc] bg-white px-5 py-3 shadow-soft lg:hidden">{links.map(link => <Link key={link.to} onClick={() => setMenuOpen(false)} to={link.to} className="block border-b border-[#fff7ef] py-3 text-sm font-semibold text-ink">{link.label}</Link>)}<Link onClick={() => setMenuOpen(false)} to="/profile" className="block py-3 text-sm font-semibold text-ink">My profile</Link></div>}
    </header>
  )
}

export function ProductCard({ product }: { product: Product }) {
  const { add } = useCart()
  return (
    <article className="group relative min-w-0">
      <Link to={`/product/${product.id}`} className="product-photo relative block overflow-hidden rounded-[19px] bg-[#fff4ec]">
        <Image src={product.image} alt={product.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" />
        {product.badge && <span className="absolute left-2.5 top-2.5 rounded-md bg-white/95 px-2 py-1 text-[9px] font-extrabold uppercase tracking-wide text-brand shadow-sm">{product.badge}</span>}
        <span className="absolute bottom-2.5 right-2.5 flex items-center gap-1 rounded-full bg-white/95 px-2 py-1 text-[10px] font-bold text-[#3d3740] shadow-sm"><Clock3 size={11} className="text-brand" />{product.eta}</span>
      </Link>
      <div className="px-0.5 pt-3">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-[#99919b]">{product.unit}</p>
        <Link to={`/product/${product.id}`} className="mt-1 block min-h-[38px] text-[13px] font-bold leading-[1.45] text-ink hover:text-brand">{product.name}</Link>
        <div className="mt-2 flex items-center justify-between gap-1">
          <div className="flex flex-wrap items-baseline gap-1.5"><span className="text-sm font-extrabold text-ink">Rs. {product.price}</span>{product.originalPrice && <span className="text-[11px] text-[#aaa2ab] line-through">Rs. {product.originalPrice}</span>}</div>
          <button onClick={() => add(product)} className="rounded-lg border border-[#cf4b43] bg-white px-3 py-1.5 text-[11px] font-extrabold uppercase text-brand transition hover:bg-brand hover:text-white" aria-label={`Add ${product.name} to cart`}>Add</button>
        </div>
      </div>
    </article>
  )
}

export function ProductGrid({ items }: { items: Product[] }) {
  if (!items.length) return <div className="rounded-2xl bg-[#fffaf5] px-6 py-12 text-center"><ShoppingBasket className="mx-auto text-brand" size={28} aria-hidden="true" /><p className="mt-3 font-bold">Nothing here just yet</p><p className="mt-1 text-sm text-muted">Try another category or check back soon.</p></div>
  return <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5">{items.map(product => <ProductCard key={product.id} product={product} />)}</div>
}

export function SectionTitle({ title, subtitle, link }: { title: string; subtitle?: string; link?: string }) {
  return <div className="mb-5 flex items-end justify-between gap-3"><div><h2 className="text-xl font-black tracking-[-.6px] text-ink sm:text-[25px]">{title}</h2>{subtitle && <p className="mt-1 text-xs text-muted sm:text-sm">{subtitle}</p>}</div>{link && <Link to={link} className="mb-1 flex shrink-0 items-center gap-1 text-xs font-bold text-brand hover:underline">View all <ArrowRight size={14} /></Link>}</div>
}

export function Footer() {
  return <footer className="mt-16 border-t border-[#f1e4dc] bg-[#fff7ef]"><div className="mx-auto flex max-w-[1320px] flex-col gap-6 px-5 py-8 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-10"><div><span className="font-black text-brand">groovy</span><span className="ml-2">Good food, good mood. Groceries delivered with a little joy.</span></div><div className="flex gap-5"><Link to="/categories" className="hover:text-brand">Shop</Link><Link to="/recipe-assistant" className="inline-flex items-center gap-1 hover:text-brand"><ChefHat size={13} />Recipe AI</Link><Link to="/orders" className="hover:text-brand">Orders</Link><Link to="/profile" className="hover:text-brand">Account</Link></div><span>(c) 2026 Groovy</span></div></footer>
}

export function LoadingState({ label = 'Getting things ready...' }: { label?: string }) {
  return <div className="flex min-h-[240px] flex-col items-center justify-center text-muted"><span className="loading-ring" /><p className="mt-4 text-sm font-medium">{label}</p></div>
}

export function EmptyState({ title, body, cta, to = '/' }: { title: string; body: string; cta: string; to?: string }) {
  return <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center"><div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#fff0e8] text-brand"><ShoppingBasket size={32} aria-hidden="true" /></div><h2 className="mt-5 text-2xl font-black text-ink">{title}</h2><p className="mt-2 text-sm leading-6 text-muted">{body}</p><Link to={to} className="mt-6 rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white hover:bg-[#b93e38]">{cta}</Link></div>
}
