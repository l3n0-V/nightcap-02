import { useState } from 'react'
import { ArrowUpRight, Heart, Martini } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import type { CocktailSummary, FavoriteActions } from '../types/cocktail'

export function CocktailPhoto({ url, name, eager = false }: { url: string | null; name: string; eager?: boolean }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)

  if (!url || url === failedUrl) return (
    <div className="photo-unavailable">
      <Martini size={34} strokeWidth={1} aria-hidden="true" />
      <span>Photo unavailable</span>
    </div>
  )

  return <img src={url} alt={name} loading={eager ? 'eager' : 'lazy'} onError={() => setFailedUrl(url)} />
}

export function FavoriteButton({ cocktail, favorites, withText = false }: {
  cocktail: CocktailSummary
  favorites: FavoriteActions
  withText?: boolean
}) {
  const saved = favorites.items.some(({ id }) => id === cocktail.id)
  const pending = favorites.pending.has(cocktail.id)

  return (
    <button
      type="button"
      className={withText ? 'button button-outline recipe-favorite' : 'favorite-icon'}
      aria-label={saved ? `Remove ${cocktail.name} from favorites` : `Save ${cocktail.name} to favorites`}
      aria-pressed={saved}
      disabled={!favorites.available || pending}
      onClick={() => favorites.toggle(cocktail)}
    >
      <Heart size={19} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
      {withText && (pending ? 'Saving…' : saved ? 'Saved to favorites' : 'Save to favorites')}
    </button>
  )
}

export function CocktailCard({ cocktail, favorites, description, reason }: {
  cocktail: CocktailSummary
  favorites: FavoriteActions
  description?: string
  reason?: string
}) {
  const { pathname, search } = useLocation()

  return (
    <article className="cocktail-card">
      <Link
        to={`/cocktail/${cocktail.id}`}
        state={{ from: pathname + search }}
        className="card-link"
      >
        <div className="card-photo"><CocktailPhoto url={cocktail.imageUrl} name="" /></div>
        <div className="card-body">
          <div className="card-title">
            <h3>{cocktail.name}</h3>
            <ArrowUpRight size={20} strokeWidth={1.5} aria-hidden="true" />
          </div>
          {description && <p>{description}</p>}
          {reason && <p className="card-match">{reason}</p>}
        </div>
      </Link>
      <FavoriteButton cocktail={cocktail} favorites={favorites} />
    </article>
  )
}
