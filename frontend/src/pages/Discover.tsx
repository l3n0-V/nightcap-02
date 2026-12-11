import { useEffect, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUpRight, Search, X } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { CocktailCard } from '../components/CocktailCard'
import { Status } from '../components/Status'
import { searchCocktails } from '../services/cocktailDb'
import type { Cocktail, FavoriteActions, TasteProfile } from '../types/cocktail'
import { getRecommendations, type Recommendation } from '../utils/recommendations'

const defaultProfile: TasteProfile = { spirits: [], flavors: [] }

function describe(cocktail: Cocktail) {
  return cocktail.ingredients.slice(0, 3).map(({ name }) => name).join(' · ') || cocktail.category || 'View the recipe'
}

function Picks({ profile, favorites }: { profile: TasteProfile; favorites: FavoriteActions }) {
  const [results, setResults] = useState<{ items: Recommendation[]; partial: boolean } | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    getRecommendations(profile)
      .then((data) => { if (active) setResults(data) })
      .catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [profile, attempt])

  function retry() {
    setFailed(false)
    setResults(null)
    setAttempt((previous) => previous + 1)
  }

  if (failed) return (
    <Status title="Cocktails are temporarily unavailable" error>
      <p>We couldn’t load recipes from TheCocktailDB.</p>
      <button type="button" className="button button-outline" onClick={retry}>Try again</button>
    </Status>
  )
  if (!results) return <Status title="Finding your cocktails…" loading />
  if (!results.items.length) return (
    <Status title="No recipes found for these picks">
      <p>Try changing your preferences or searching by cocktail name.</p>
      <Link className="text-link" to="/profile">Edit my palate <ArrowRight size={16} /></Link>
    </Status>
  )

  return (
    <>
      {results.partial && <div className="inline-notice" role="status">
        Some recipes couldn’t load. <button type="button" className="text-link" onClick={retry}>Try again</button>
      </div>}
      <div className="cocktail-grid">
        {results.items.map(({ cocktail, reason }) => (
          <CocktailCard key={cocktail.id} cocktail={cocktail} favorites={favorites} description={describe(cocktail)} reason={reason} />
        ))}
      </div>
    </>
  )
}

function SearchResults({ query, favorites }: { query: string; favorites: FavoriteActions }) {
  const [results, setResults] = useState<Cocktail[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      searchCocktails(query, controller.signal)
        .then((drinks) => { if (!controller.signal.aborted) setResults(drinks) })
        .catch(() => { if (!controller.signal.aborted) setFailed(true) })
    }, 300)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [query, attempt])

  if (failed) return (
    <Status title="Search is temporarily unavailable" error>
      <p>We couldn’t reach TheCocktailDB.</p>
      <button type="button" className="button button-outline" onClick={() => {
        setFailed(false)
        setAttempt((value) => value + 1)
      }}>Try again</button>
    </Status>
  )
  if (!results) return <Status title="Searching the menu…" loading />
  if (!results.length) return <Status title={`No cocktails found for “${query}”`}><p>Try a different cocktail name.</p></Status>

  return (
    <div className="cocktail-grid">
      {results.map((cocktail) => (
        <CocktailCard key={cocktail.id} cocktail={cocktail} favorites={favorites} description={describe(cocktail)} />
      ))}
    </div>
  )
}

export function Discover({ profile, profilePending, favorites }: {
  profile: TasteProfile | null
  profilePending: boolean
  favorites: FavoriteActions
}) {
  const [searchParams, setSearchParams] = useSearchParams()
  const searchText = searchParams.get('q') ?? ''
  const query = searchText.trim()
  const personalized = Boolean(profile?.spirits.length || profile?.flavors.length)
  const selection = profile ?? defaultProfile

  function updateQuery(value: string) {
    setSearchParams(value ? { q: value } : {}, { replace: true })
  }

  return (
    <div className="shell">
      <section className="hero" aria-labelledby="hero-heading">
        <div className="hero-copy">
          <div className="hero-kicker"><span /> Your personal cocktail companion</div>
          <h1 id="hero-heading">Good taste.<br /><em>Better cocktails.</em></h1>
          <p>{personalized
            ? 'Welcome back. Find a recipe that suits your taste, then save it for the next round.'
            : 'Find your next favorite cocktail. Explore the classics or tell us what you like and we’ll pick a few for you.'}</p>
          <div className="hero-actions">
            <a className="button button-primary" href="#discover-picks">Explore cocktails <ArrowDown size={17} /></a>
            <Link className="text-link" to="/profile">{personalized ? 'Edit my palate' : 'Set my palate'} <ArrowRight size={17} /></Link>
          </div>
        </div>
        <Link className="hero-feature" to="/cocktail/11001" state={{ from: '/' }}>
          <img src="/old-fashioned.jpg" alt="An amber Old Fashioned with ice, orange peel and a cherry" fetchPriority="high" />
          <div className="feature-caption">
            <div><span>From the classics</span><strong>Old Fashioned</strong></div>
            <ArrowUpRight size={25} strokeWidth={1.5} aria-hidden="true" />
          </div>
        </Link>
      </section>

      <section className="collection" id="discover-picks" aria-labelledby="collection-heading">
        <div className="collection-heading">
          <div>
            <h2 id="collection-heading">{query ? 'Search results' : 'Picked for your palate.'}</h2>
            <p>{query ? `Cocktails matching “${query}”` : personalized
              ? 'A few recipes selected for the tastes you saved.'
              : 'Start with the classics, from a Negroni to a well-made Margarita.'}</p>
          </div>
          <div className="search-field" role="search">
            <Search size={18} strokeWidth={1.7} aria-hidden="true" />
            <input type="search" aria-label="Search cocktails" placeholder="Search cocktails…" value={searchText}
              maxLength={80} onChange={(event) => updateQuery(event.target.value)} />
            {searchText && <button type="button" aria-label="Clear search" onClick={() => updateQuery('')}><X size={17} /></button>}
          </div>
        </div>
        {query
          ? <SearchResults key={query} query={query} favorites={favorites} />
          : profilePending ? <Status title="Finding your cocktails…" loading />
            : <Picks key={JSON.stringify(selection)} profile={selection} favorites={favorites} />}
      </section>
    </div>
  )
}
