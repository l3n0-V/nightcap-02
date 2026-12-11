import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'

const defaultPath = fileURLToPath(new URL('../data/nightcap.sqlite', import.meta.url))
const databasePath = process.env.NIGHTCAP_DB_PATH || defaultPath
mkdirSync(dirname(databasePath), { recursive: true })
const database = new DatabaseSync(databasePath)

database.exec(`
  PRAGMA busy_timeout = 5000;

  CREATE TABLE IF NOT EXISTS taste_profile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    preferred_spirits TEXT NOT NULL,
    preferred_flavors TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS favorites (
    cocktail_id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    image_url TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`)

const selectProfile = database.prepare('SELECT preferred_spirits, preferred_flavors FROM taste_profile WHERE id = 1')
const upsertProfile = database.prepare(`
  INSERT INTO taste_profile (id, preferred_spirits, preferred_flavors) VALUES (1, ?, ?)
  ON CONFLICT(id) DO UPDATE SET
    preferred_spirits = excluded.preferred_spirits,
    preferred_flavors = excluded.preferred_flavors
`)

const favoriteColumns = 'cocktail_id AS id, name, image_url AS imageUrl, created_at AS createdAt'
const selectFavorites = database.prepare(`SELECT ${favoriteColumns} FROM favorites ORDER BY created_at DESC, rowid DESC`)
const selectFavorite = database.prepare(`SELECT ${favoriteColumns} FROM favorites WHERE cocktail_id = ?`)
const insertFavorite = database.prepare(`
  INSERT INTO favorites (cocktail_id, name, image_url) VALUES (?, ?, ?)
  ON CONFLICT(cocktail_id) DO NOTHING
`)
const deleteFavorite = database.prepare('DELETE FROM favorites WHERE cocktail_id = ?')
const checkDatabase = database.prepare('SELECT 1 FROM sqlite_schema LIMIT 1')

export function checkHealth() {
  checkDatabase.get()
}

export function getProfile() {
  const row = selectProfile.get()
  return row ? {
    spirits: JSON.parse(row.preferred_spirits),
    flavors: JSON.parse(row.preferred_flavors),
  } : { spirits: [], flavors: [] }
}

export function saveProfile(spirits, flavors) {
  upsertProfile.run(JSON.stringify(spirits), JSON.stringify(flavors))
  return { spirits, flavors }
}

export function getFavorites() {
  return selectFavorites.all()
}

export function addFavorite({ id, name, imageUrl }) {
  const result = insertFavorite.run(id, name, imageUrl)
  return { created: result.changes === 1, favorite: selectFavorite.get(id) }
}

export function removeFavorite(id) {
  deleteFavorite.run(id)
}
