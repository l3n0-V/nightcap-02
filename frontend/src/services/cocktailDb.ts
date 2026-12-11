import axios from 'axios'
import type { Cocktail, CocktailSummary } from '../types/cocktail'

type RawDrink = Record<string, string | null | undefined>

const api = axios.create({
  baseURL: 'https://www.thecocktaildb.com/api/json/v1/1/',
  timeout: 8000,
})

async function getDrinks(path: string, params: Record<string, string>, signal?: AbortSignal) {
  const { data } = await api.get<{ drinks: RawDrink[] | null } | null>(path, { params, signal })
  return Array.isArray(data?.drinks) ? data.drinks : []
}

function clean(value: string | null | undefined) {
  return typeof value === 'string' ? value.trim() || null : null
}

function toSummary(drink: RawDrink): CocktailSummary | null {
  const id = clean(drink?.idDrink)
  const name = clean(drink?.strDrink)
  if (!id || !/^\d{1,16}$/.test(id) || !name) return null
  return { id, name, imageUrl: clean(drink.strDrinkThumb) }
}

function toCocktail(drink: RawDrink): Cocktail | null {
  const summary = toSummary(drink)
  if (!summary) return null

  const ingredients: Cocktail['ingredients'] = []
  for (let slot = 1; slot <= 15; slot++) {
    const name = clean(drink[`strIngredient${slot}`])
    if (name) ingredients.push({ name, measure: clean(drink[`strMeasure${slot}`]) })
  }

  return {
    ...summary,
    ingredients,
    category: clean(drink.strCategory),
    glass: clean(drink.strGlass),
    instructions: clean(drink.strInstructions),
  }
}

// Cache shared requests within the current tab. Rejected requests can be retried.
function remember<T>(cache: Map<string, Promise<T>>, key: string, request: () => Promise<T>, limit: number) {
  const cached = cache.get(key)
  if (cached) return cached
  const result = request().catch((error: unknown) => {
    if (cache.get(key) === result) cache.delete(key)
    throw error
  })
  if (cache.size >= limit) {
    const oldestKey = cache.keys().next().value
    if (oldestKey !== undefined) cache.delete(oldestKey)
  }
  cache.set(key, result)
  return result
}

const detailCache = new Map<string, Promise<Cocktail | null>>()
const filterCache = new Map<string, Promise<CocktailSummary[]>>()

export function getCocktail(id: string) {
  return remember(detailCache, id, async () => {
    const drinks = await getDrinks('lookup.php', { i: id })
    return drinks[0] ? toCocktail(drinks[0]) : null
  }, 80)
}

export function filterByIngredient(ingredient: string) {
  return remember(filterCache, ingredient, async () => {
    const drinks = await getDrinks('filter.php', { i: ingredient })
    return drinks.map(toSummary).filter((drink) => drink !== null)
  }, 12)
}

export async function searchCocktails(query: string, signal: AbortSignal) {
  const drinks = await getDrinks('search.php', { s: query }, signal)
  return drinks.map(toCocktail).filter((drink) => drink !== null)
}
