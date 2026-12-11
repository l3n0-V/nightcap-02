import { useEffect, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { CocktailPhoto, FavoriteButton } from '../components/CocktailCard'
import { Status } from '../components/Status'
import { getCocktail } from '../services/cocktailDb'
import type { Cocktail, FavoriteActions } from '../types/cocktail'

function Recipe({ id, favorites }: { id: string; favorites: FavoriteActions }) {
  const [cocktail, setCocktail] = useState<Cocktail | null | undefined>(undefined)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    getCocktail(id)
      .then((drink) => { if (active) setCocktail(drink) })
      .catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [id, attempt])

  if (failed) return (
    <Status title="We couldn’t load this recipe" error>
      <p>TheCocktailDB might be temporarily unavailable.</p>
      <button className="button button-outline" type="button" onClick={() => {
        setFailed(false)
        setAttempt((value) => value + 1)
      }}>Try again</button>
    </Status>
  )
  if (cocktail === undefined) return <Status title="Loading your recipe…" loading />
  if (!cocktail) return <Status title="Cocktail not found"><p>Explore Discover for a different recipe.</p></Status>

  return (
    <article className="recipe">
      <div className="recipe-photo"><CocktailPhoto url={cocktail.imageUrl} name={cocktail.name} eager /></div>
      <div className="recipe-copy">
        <h1>{cocktail.name}</h1>
        {cocktail.glass && <p className="glassware">Serve in <strong>{cocktail.glass}</strong></p>}
        <FavoriteButton cocktail={cocktail} favorites={favorites} withText />
        <section className="ingredient-section" aria-labelledby="ingredients-heading">
          <h2 id="ingredients-heading">Ingredients</h2>
          {cocktail.ingredients.length ? <ul className="ingredient-list">
            {cocktail.ingredients.map(({ name, measure }, index) => (
              <li key={`${name}-${index}`}><span>{name}</span>{measure && <span>{measure}</span>}</li>
            ))}
          </ul> : <p>Ingredients are currently unavailable.</p>}
        </section>
        <section className="method-section" aria-labelledby="method-heading">
          <h2 id="method-heading">Preparation</h2>
          <p>{cocktail.instructions || 'Preparation instructions are currently unavailable.'}</p>
        </section>
      </div>
    </article>
  )
}

export function Details({ favorites }: { favorites: FavoriteActions }) {
  const { id } = useParams()
  const { state } = useLocation()
  const from = typeof state?.from === 'string' && (state.from === '/favorites' || state.from.startsWith('/?')) ? state.from : '/'

  return (
    <div className="shell inner-page details-page">
      <Link className="text-link back-link" to={from}><ArrowLeft size={17} /> Back to {from === '/favorites' ? 'Favorites' : 'Discover'}</Link>
      {id && /^\d{1,16}$/.test(id)
        ? <Recipe key={id} id={id} favorites={favorites} />
        : <Status title="Cocktail not found"><p>Explore Discover for a different recipe.</p></Status>}
    </div>
  )
}
