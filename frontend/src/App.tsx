import { useEffect, useState } from 'react'
import { Martini } from 'lucide-react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { Details } from './pages/Details'
import { Discover } from './pages/Discover'
import { Favorites } from './pages/Favorites'
import { Profile } from './pages/Profile'
import { Status } from './components/Status'
import { nightcap } from './services/nightcap'
import type { CocktailSummary, FavoriteActions, TasteProfile } from './types/cocktail'

function useSavedData<T>(request: (signal: AbortSignal) => Promise<T>) {
  const [data, setData] = useState<T | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    request(controller.signal)
      .then((value) => { if (!controller.signal.aborted) setData(value) })
      .catch(() => { if (!controller.signal.aborted) setFailed(true) })
    return () => controller.abort()
  }, [request, attempt])

  function retry() {
    setFailed(false)
    setAttempt((value) => value + 1)
  }

  return { data, setData, failed, retry }
}

export default function App() {
  const profile = useSavedData(nightcap.getProfile)
  const saved = useSavedData(nightcap.getFavorites)
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set())
  const [favoriteError, setFavoriteError] = useState('')
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
    const titles: Record<string, string> = { '/': 'Good taste. Better cocktails.', '/profile': 'My palate', '/favorites': 'Favorites' }
    document.title = `${titles[pathname] || 'Cocktail recipe'} · NIGHTCAP.`
  }, [pathname])

  async function saveProfile(draft: TasteProfile) {
    profile.setData(await nightcap.saveProfile(draft))
  }

  async function toggleFavorite(cocktail: CocktailSummary) {
    if (!saved.data || pending.has(cocktail.id)) return
    const wasSaved = saved.data.some(({ id }) => id === cocktail.id)
    setPending((current) => new Set(current).add(cocktail.id))
    setFavoriteError('')

    try {
      if (wasSaved) {
        await nightcap.removeFavorite(cocktail.id)
        saved.setData((items) => items?.filter(({ id }) => id !== cocktail.id) ?? [])
      } else {
        const favorite = await nightcap.addFavorite(cocktail)
        saved.setData((items) => [favorite, ...(items ?? []).filter(({ id }) => id !== cocktail.id)])
      }
    } catch {
      setFavoriteError(`We couldn’t ${wasSaved ? 'remove' : 'save'} ${cocktail.name}. Please try again.`)
    } finally {
      setPending((current) => new Set([...current].filter((id) => id !== cocktail.id)))
    }
  }

  const favorites: FavoriteActions = {
    items: saved.data ?? [],
    pending,
    available: saved.data !== null,
    toggle: (cocktail: CocktailSummary) => { void toggleFavorite(cocktail) },
  }

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="site-header">
        <div className="shell header-inner">
          <Link className="brand" to="/" aria-label="Nightcap home"><Martini size={21} strokeWidth={1.45} aria-hidden="true" /> NIGHTCAP<span>.</span></Link>
          <nav aria-label="Main navigation">
            <NavLink to="/" end>Discover</NavLink>
            <NavLink to="/profile">My Palate</NavLink>
            <NavLink to="/favorites">Favorites</NavLink>
          </nav>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        {profile.failed && pathname === '/' && <div className="shell inline-notice site-notice" role="alert">
          Your palate couldn’t load. <button className="text-link" type="button" onClick={profile.retry}>Try again</button>
        </div>}
        {saved.failed && pathname !== '/favorites' && <div className="shell inline-notice site-notice" role="alert">
          Your favorites couldn’t load. <button className="text-link" type="button" onClick={saved.retry}>Try again</button>
        </div>}
        {favoriteError && <div className="shell inline-notice site-notice" role="alert">
          {favoriteError} <button className="text-link" type="button" onClick={() => setFavoriteError('')}>Dismiss</button>
        </div>}

        <Routes>
          <Route path="/" element={<Discover profile={profile.data} profilePending={!profile.data && !profile.failed} favorites={favorites} />} />
          <Route path="/profile" element={<Profile profile={profile.data} failed={profile.failed} retry={profile.retry} saveProfile={saveProfile} />} />
          <Route path="/favorites" element={<Favorites favorites={favorites} failed={saved.failed} retry={saved.retry} />} />
          <Route path="/cocktail/:id" element={<Details favorites={favorites} />} />
          <Route path="*" element={<div className="shell inner-page"><Status title="Page not found">
            <Link to="/" className="button button-primary">Back to Discover</Link>
          </Status></div>} />
        </Routes>
      </main>

      <footer className="site-footer">
        <div className="shell footer-inner">
          <Link className="brand" to="/">NIGHTCAP<span>.</span></Link>
          <p>Recipes and photography by <a href="https://www.thecocktaildb.com/">TheCocktailDB</a>.</p>
        </div>
      </footer>
    </>
  )
}
