import { filterByIngredient, getCocktail } from '../services/cocktailDb'
import type { Cocktail, Flavor, Spirit, TasteProfile } from '../types/cocktail'

const classics = ['11003', '11007', '11000', '11001', '11004', '11009']
const flavorClassics = [...classics, '11728', '11006', '13621', '17207']
const candidateLimit = 12
const resultLimit = 6

// A thin filter response can be supplemented with verified TheCocktailDB recipe IDs.
// Recipes and their flavor matches still come from live ingredient lists.
const spiritClassics: Record<Spirit, string[]> = {
  Gin: ['11003', '11728', '12402', '17255', '17180', '17197'],
  Whiskey: ['11001', '11004', '11008', '17206', '17251'],
  Rum: ['11000', '11006', '17211', '11690', '17207', '11288'],
  Vodka: ['11009', '17196', '14167', '11113', '12162', '12528'],
  Tequila: ['11007', '17253', '13621', '11112', '17216', '17217'],
}

const spiritPatterns: Record<Spirit, RegExp> = {
  Gin: /\bgin\b/i,
  Whiskey: /\b(whisk(?:e)?y|bourbon|scotch|rye)\b/i,
  Rum: /\brum\b/i,
  Vodka: /\bvodka\b/i,
  Tequila: /\btequila\b/i,
}

const flavorPatterns: Record<Exclude<Flavor, 'Dry'>, RegExp> = {
  Sweet: /\b(sugars?|syrups?|honey|grenadine|amaretto|kahl[uú]a|triple sec|cointreau|sweet vermouth|sweet liqueur|coffee liqueur|maraschino liqueur|cr[eè]me de cacao)\b/i,
  Sour: /\b(lemon|lime|sour mix|sweet and sour)\b/i,
  Bitter: /\b(bitters|campari|aperol|fernet)\b/i,
  Fruity: /\b(pineapple|orange|cranberr(?:y|ies)|grapefruit|peach|passion fruit|raspberr(?:y|ies)|strawberr(?:y|ies)|apple juice|fruit juice)\b/i,
}

export interface Recommendation {
  cocktail: Cocktail
  reason: string
}

function matchesFlavor(flavor: Flavor, ingredients: string[]) {
  if (flavor !== 'Dry') return ingredients.some((ingredient) => flavorPatterns[flavor].test(ingredient))

  const hasDryVermouth = ingredients.some((ingredient) => /\bdry vermouth\b/i.test(ingredient))
  const hasSpirit = Object.values(spiritPatterns).some((pattern) => ingredients.some((ingredient) => pattern.test(ingredient)))
  const hasSweetener = ingredients.some((ingredient) => flavorPatterns.Sweet.test(ingredient) || /\b(juice|cola|soda|sweet|liqueur)\b/i.test(ingredient))
  return hasDryVermouth || (hasSpirit && ingredients.length <= 4 && !hasSweetener)
}

function addBalancedCandidates(ids: Set<string>, lists: string[][]) {
  for (let index = 0; index < candidateLimit && ids.size < candidateLimit; index++) {
    for (const list of lists) {
      if (list[index]) ids.add(list[index])
      if (ids.size === candidateLimit) return
    }
  }
}

async function collectCandidates({ spirits, flavors }: TasteProfile) {
  if (!spirits.length) return { ids: flavors.length ? flavorClassics : classics, partial: false }

  const filterGroups = spirits.map((spirit) => spirit === 'Whiskey' ? ['Whiskey', 'Bourbon', 'Scotch'] : [spirit])
  const groups = await Promise.all(filterGroups.map((terms) => Promise.allSettled(terms.map(filterByIngredient))))
  const partial = groups.some((group) => group.some((result) => result.status === 'rejected'))
  const lists = groups.map((group) => {
    const variants = group.map((result) => result.status === 'fulfilled' ? result.value : [])
    return Array.from({ length: candidateLimit }, (_, index) => variants.flatMap((list) => list[index] ? [list[index].id] : [])).flat()
  })

  // Round-robin across chosen spirits before truncating the unique pool.
  const ids = new Set<string>()
  addBalancedCandidates(ids, lists)
  if (ids.size < resultLimit) {
    addBalancedCandidates(ids, spirits.map((spirit) => spiritClassics[spirit]))
  }
  return { ids: [...ids], partial }
}

export async function getRecommendations(profile: TasteProfile): Promise<{ items: Recommendation[]; partial: boolean }> {
  const candidates = await collectCandidates(profile)
  const results = await Promise.allSettled(candidates.ids.map(getCocktail))
  const partial = candidates.partial || results.some((result) => result.status === 'rejected')

  const ranked = results.flatMap((result) => {
    if (result.status === 'rejected' || !result.value) return []
    const cocktail = result.value
    const ingredients = cocktail.ingredients.map(({ name }) => name)
    const spirits = profile.spirits.filter((spirit) => ingredients.some((name) => spiritPatterns[spirit].test(name)))
    if (profile.spirits.length && !spirits.length) return []
    const flavors = profile.flavors.filter((flavor) => matchesFlavor(flavor, ingredients))
    const matches = [
      ...spirits.map((spirit) => spirit.toLowerCase()),
      ...(flavors.length ? [`${flavors.map((flavor) => flavor.toLowerCase()).join(', ')} flavors`] : []),
    ]
    return [{
      cocktail,
      score: flavors.length * 2 + spirits.length,
      reason: matches.length ? `Matches your taste for ${matches.join(' and ')}.`
        : profile.flavors.length && !profile.spirits.length ? 'A classic pick from the menu.' : '',
    }]
  })

  if (!ranked.length && partial) throw new Error('Cocktail recipes are temporarily unavailable.')
  ranked.sort((left, right) => right.score - left.score)
  return { items: ranked.slice(0, resultLimit), partial }
}
