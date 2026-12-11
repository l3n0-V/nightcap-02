import express from 'express'
import { addFavorite, checkHealth, getFavorites, getProfile, removeFavorite, saveProfile } from './database.js'

const spirits = ['Gin', 'Whiskey', 'Rum', 'Vodka', 'Tequila']
const flavors = ['Sweet', 'Sour', 'Bitter', 'Fruity', 'Dry']
const app = express()
const port = process.env.PORT || 3001

app.disable('x-powered-by')
app.use('/api', express.json({ limit: '16kb' }))

function validPreferences(values, choices) {
  return Array.isArray(values) && values.length <= choices.length && values.every((value) => choices.includes(value))
}

function validCocktailId(id) {
  return typeof id === 'string' && /^\d{1,16}$/.test(id)
}

function validImageUrl(value) {
  if (value === null) return true
  if (typeof value !== 'string' || value.length > 2048) return false
  try {
    const url = new URL(value)
    return ['https://www.thecocktaildb.com', 'https://thecocktaildb.com'].includes(url.origin) &&
      !url.username && !url.password
  } catch {
    return false
  }
}

app.get('/api/health', (_req, res) => {
  checkHealth()
  res.json({ status: 'ok' })
})

app.get('/api/profile', (_req, res) => {
  res.json(getProfile())
})

app.put('/api/profile', (req, res) => {
  const { spirits: selectedSpirits, flavors: selectedFlavors } = req.body ?? {}
  if (!validPreferences(selectedSpirits, spirits) || !validPreferences(selectedFlavors, flavors)) {
    return res.status(400).json({ error: 'Send arrays containing valid spirits and flavors.' })
  }
  res.json(saveProfile([...new Set(selectedSpirits)], [...new Set(selectedFlavors)]))
})

app.get('/api/favorites', (_req, res) => {
  res.json(getFavorites())
})

app.post('/api/favorites', (req, res) => {
  const { id, name, imageUrl = null } = req.body ?? {}
  if (!validCocktailId(id) || typeof name !== 'string' || !name.trim() || name.length > 160 || !validImageUrl(imageUrl)) {
    return res.status(400).json({ error: 'Send a valid cocktail ID, name, and optional TheCocktailDB image URL.' })
  }
  const { created, favorite } = addFavorite({ id, name: name.trim(), imageUrl })
  res.status(created ? 201 : 200).json(favorite)
})

app.delete('/api/favorites/:id', (req, res) => {
  if (!validCocktailId(req.params.id)) {
    return res.status(400).json({ error: 'Send a valid cocktail ID.' })
  }
  removeFavorite(req.params.id)
  res.status(204).end()
})

app.use((_req, res) => res.status(404).json({ error: 'API route not found.' }))

app.use((error, _req, res, _next) => {
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'The request body must contain valid JSON.' })
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ error: 'The request body is too large.' })
  }
  if (error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ error: 'The API could not read this request.' })
  }
  console.error(error)
  res.status(500).json({ error: 'The server could not complete the request.' })
})

app.listen(port, '127.0.0.1', () => {
  console.log(`NIGHTCAP API listening on http://127.0.0.1:${port}`)
})
