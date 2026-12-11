import axios from 'axios'
import type { CocktailSummary, Favorite, TasteProfile } from '../types/cocktail'

const api = axios.create({ baseURL: '/api', timeout: 6000 })

export const nightcap = {
  async getProfile(signal: AbortSignal) {
    return (await api.get<TasteProfile>('/profile', { signal })).data
  },
  async saveProfile(profile: TasteProfile) {
    return (await api.put<TasteProfile>('/profile', profile)).data
  },
  async getFavorites(signal: AbortSignal) {
    return (await api.get<Favorite[]>('/favorites', { signal })).data
  },
  async addFavorite({ id, name, imageUrl }: CocktailSummary) {
    return (await api.post<Favorite>('/favorites', { id, name, imageUrl })).data
  },
  async removeFavorite(id: string) {
    await api.delete(`/favorites/${encodeURIComponent(id)}`)
  },
}
