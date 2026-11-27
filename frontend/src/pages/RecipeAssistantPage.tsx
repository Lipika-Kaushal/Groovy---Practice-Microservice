import { useState } from 'react'
import axios from 'axios'
import { ArrowRight, ChefHat, Clock3, LoaderCircle, Plus, Sparkles } from 'lucide-react'
import type { Product } from '../data/catalog'
import { useCart } from '../context/CartContext'
import { api } from '../lib/api'

type RecipeIngredient = {
  label: string
  quantity: string
  product_name: string | null
}

type Recipe = {
  name: string
  description: string
  time: string
  tags: string[]
  ingredients: RecipeIngredient[]
  steps: string[]
}

export function RecipeAssistantPage({ products }: { products: Product[] }) {
  const [prompt, setPrompt] = useState('')
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [addedRecipe, setAddedRecipe] = useState('')
  const { add } = useCart()

  const generate = async (value: string) => {
    const request = value.trim()
    if (request.length < 3) {
      setError('Please enter at least 3 characters so the AI can create a recipe.')
      return
    }
    setPrompt(request)
    setLoading(true)
    setError('')
    setRecipes([])
    setAddedRecipe('')
    try {
      const response = await api.post<{ recipes: Recipe[] }>(
        '/catalog/recipes/generate',
        { prompt: request },
        { timeout: 180000 },
      )
      setRecipes(response.data.recipes)
    } catch (requestError) {
      const message = axios.isAxiosError(requestError)
        ? requestError.response?.data?.detail ?? 'Recipe generation failed. Please try again.'
        : 'Recipe generation failed. Please try again.'
      setError(String(message))
    } finally {
      setLoading(false)
    }
  }

  const addRecipe = (recipe: Recipe) => {
    recipe.ingredients.forEach(ingredient => {
      const product = products.find(item => item.name === ingredient.product_name)
      if (product) add(product)
    })
    setAddedRecipe(recipe.name)
  }

  return (
    <main className="page-wrap">
      <section className="overflow-hidden rounded-[30px] border border-[#f4d8cc] bg-gradient-to-br from-[#fff0e8] via-[#fff8f1] to-white p-6 sm:p-10">
        <div className="mx-auto max-w-3xl text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-brand shadow-soft"><ChefHat size={27} /></span>
          <p className="mt-5 text-[10px] font-extrabold uppercase tracking-[.18em] text-brand">Groovy AI kitchen</p>
          <h1 className="mt-2 text-3xl font-black tracking-[-1px] text-ink sm:text-[42px]">A little inspiration.<br className="sm:hidden" /> A delicious basket.</h1>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted">Tell us what you're craving or what's already in your kitchen. We'll find a simple recipe and the groceries to make it.</p>
          <form onSubmit={event => { event.preventDefault(); void generate(prompt) }} className="mx-auto mt-7 flex max-w-2xl flex-col gap-2 rounded-2xl border border-[#f0dfd4] bg-white p-2 shadow-soft sm:flex-row">
            <input value={prompt} onChange={event => setPrompt(event.target.value)} placeholder='Try "vegan dinner with chickpeas" or "a quick chocolate dessert"' className="min-h-12 min-w-0 flex-1 rounded-xl px-4 text-sm text-ink outline-none placeholder:text-[#a99b91]" aria-label="Ingredients or recipe craving" maxLength={500} />
            <button type="submit" disabled={loading} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-extrabold text-white transition hover:bg-[#b93e38] disabled:cursor-wait disabled:opacity-70">{loading ? <><LoaderCircle size={16} className="animate-spin" /> Creating recipes...</> : <><Sparkles size={16} /> Generate with AI</>}</button>
          </form>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            {['vegan dinner with chickpeas', 'quick breakfast with eggs', 'gluten-free dessert'].map(suggestion => <button key={suggestion} onClick={() => { setPrompt(suggestion); void generate(suggestion) }} disabled={loading} className="rounded-full border border-[#efd8cc] bg-white/80 px-3 py-1.5 text-[11px] font-semibold text-[#866d61] transition hover:border-brand hover:text-brand disabled:opacity-50">{suggestion}</button>)}
          </div>
          <p className="mt-3 text-[10px] text-[#9b8a80]">Each request is sent to your local Ollama model and matched against Groovy's live product catalog.</p>
        </div>
      </section>

      <section className="mt-9">
        <div className="mb-5 flex items-end justify-between gap-3">
          <div><p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-brand">{recipes.length ? 'Made for your request' : 'Your personal recipe assistant'}</p><h2 className="mt-1 text-2xl font-black tracking-[-.6px] text-ink">{recipes.length ? `Recipes for "${prompt}"` : 'Recipes made just for you'}</h2></div>
          <span className="hidden items-center gap-1 text-xs font-semibold text-muted sm:flex"><Sparkles size={14} className="text-brand" /> Generated by Ollama</span>
        </div>
        <div className="grid gap-5 lg:grid-cols-3">
          {recipes.map((recipe, recipeIndex) => {
            const available = recipe.ingredients.map(ingredient => ({ ingredient, product: products.find(item => item.name === ingredient.product_name) }))
            const matchedCount = available.filter(item => item.product).length
            return <article key={`${recipe.name}-${recipeIndex}`} className="flex flex-col rounded-3xl border border-[#f0e4db] bg-white p-5 shadow-[0_8px_30px_rgba(127,66,50,0.05)]">
              <div className="flex items-start justify-between gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#fff0e8] text-brand"><ChefHat size={21} /></span><span className="inline-flex items-center gap-1 rounded-full bg-[#fff8f1] px-3 py-1.5 text-[10px] font-bold text-[#866d61]"><Clock3 size={12} />{recipe.time}</span></div>
              <h3 className="mt-4 text-lg font-black text-ink">{recipe.name}</h3>
              <p className="mt-1 min-h-10 text-xs leading-5 text-muted">{recipe.description}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">{recipe.tags.slice(0, 3).map(tag => <span key={tag} className="rounded-full bg-[#fff6ef] px-2.5 py-1 text-[10px] font-semibold capitalize text-[#98766a]">{tag}</span>)}</div>
              <div className="mt-5 border-t border-[#f2e8e1] pt-4">
                <div className="mb-2 flex items-center justify-between"><h4 className="text-xs font-extrabold text-ink">What you'll need</h4><span className="text-[10px] font-semibold text-muted">{matchedCount}/{available.length} in Groovy</span></div>
                <ul className="space-y-2">
                  {available.map(({ ingredient, product }) => <li key={ingredient.label} className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#655951]">{ingredient.label}<span className="ml-1 text-[#a99b91]"> -  {ingredient.quantity}</span></span>
                    {product ? <button onClick={() => add(product)} aria-label={`Add ${product.name} to basket`} className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#f0c9bd] px-2 py-1 font-bold text-brand transition hover:bg-[#fff0e8]"><Plus size={12} /> Add</button> : <span className="text-[10px] text-[#a99b91]">Not listed</span>}
                  </li>)}
                </ul>
              </div>
              <details className="mt-4 rounded-xl bg-[#fffaf6] px-3 py-2.5">
                <summary className="cursor-pointer text-xs font-bold text-[#76594e]">Quick method</summary>
                <ol className="mt-2 list-inside list-decimal space-y-1.5 text-[11px] leading-5 text-muted">{recipe.steps.map(step => <li key={step}>{step}</li>)}</ol>
              </details>
              <button onClick={() => addRecipe(recipe)} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-3 text-xs font-extrabold text-white transition hover:bg-[#b93e38]">Add available ingredients <ArrowRight size={14} /></button>
            </article>
          })}
        </div>
        {loading && <p role="status" className="mt-5 text-center text-sm text-muted">Ollama is creating recipes from your prompt...</p>}
        {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        {!loading && !error && !recipes.length && <p className="mt-5 rounded-xl border border-[#f0e4db] bg-white px-4 py-5 text-center text-sm text-muted">Enter ingredients, a dish, or a dietary preference above. Your Ollama model will create recipes just for you.</p>}
        {addedRecipe && <p role="status" className="mt-5 rounded-xl border border-[#dce9cf] bg-[#f4f8ef] px-4 py-3 text-sm font-semibold text-[#55713d]">Ingredients for {addedRecipe} were added to your basket.</p>}
      </section>
    </main>
  )
}
