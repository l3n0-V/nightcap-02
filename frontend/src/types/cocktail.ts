export const SPIRITS = ['Gin', 'Whiskey', 'Rum', 'Vodka', 'Tequila'] as const
export const FLAVORS = ['Sweet', 'Sour', 'Bitter', 'Fruity', 'Dry'] as const

export type Spirit = (typeof SPIRITS)[number]
export type Flavor = (typeof FLAVORS)[number]

export interface TasteProfile {
  spirits: Spirit[]
  flavors: Flavor[]
}

export interface CocktailSummary {
  id: string
  name: string
  imageUrl: string | null
}

export interface Cocktail extends CocktailSummary {
  category: string | null
  glass: string | null
  instructions: string | null
  ingredients: { name: string; measure: string | null }[]
}

export interface Favorite extends CocktailSummary {
  createdAt: string
}

export interface FavoriteActions {
  items: Favorite[]
  pending: ReadonlySet<string>
  available: boolean
  toggle: (cocktail: CocktailSummary) => void
}
