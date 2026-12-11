import { ArrowRight, Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CocktailCard } from '../components/CocktailCard'
import { Status } from '../components/Status'
import type { FavoriteActions } from '../types/cocktail'

export function Favorites({ favorites, failed, retry }: { favorites: FavoriteActions; failed: boolean; retry: () => void }) {
  return (
    <div className="shell inner-page">
      <header className="page-heading">
        <h1>Favorites.</h1>
        <p>Keep the recipes you love close at hand for your next round.</p>
      </header>
      {failed ? <Status title="We couldn’t load your favorites" error>
        <button className="button button-outline" type="button" onClick={retry}>Try again</button>
      </Status> : !favorites.available ? <Status title="Loading your favorites…" loading /> : favorites.items.length ? (
        <div className="cocktail-grid">
          {favorites.items.map((cocktail) => <CocktailCard key={cocktail.id} cocktail={cocktail} favorites={favorites} />)}
        </div>
      ) : (
        <div className="empty-favorites">
          <Heart size={32} strokeWidth={1.2} aria-hidden="true" />
          <h2>No favorites yet.</h2>
          <p>Tap the heart on a cocktail to keep its recipe here.</p>
          <Link className="button button-primary" to="/">Discover cocktails <ArrowRight size={17} /></Link>
        </div>
      )}
    </div>
  )
}
