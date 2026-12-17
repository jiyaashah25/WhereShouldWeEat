import axios from 'axios'

const RAW_API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
const API_BASE_URL = RAW_API_BASE_URL.trim().replace(/\/+$/, '').replace(/\/api$/, '')

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

export function getErrorMessage(error) {
  if (error.response) {
    const detail = error.response.data?.detail
    if (Array.isArray(detail)) {
      return detail.map((d) => `${d.loc?.slice(-1)[0] || 'Field'}: ${d.msg}`).join(', ')
    }
    if (detail) return String(detail)
    return `Request failed (${error.response.status} ${error.response.statusText || ''})`.trim()
  }
  if (error.request) {
    return 'Unable to reach the server. Please check your connection or CORS configuration.'
  }
  return error.message || 'An unexpected error occurred.'
}

export const restaurantApi = {
  async getAll(filters = {}) {
    const params = {}
    if (filters.search?.trim()) params.search = filters.search.trim()
    if (filters.cuisine?.trim()) params.cuisine = filters.cuisine.trim()
    if (filters.location?.trim()) params.location = filters.location.trim()
    if (filters.price_range) params.price_range = filters.price_range
    if (filters.max_cost) params.max_cost = Number(filters.max_cost)
    if (filters.min_rating) params.min_rating = Number(filters.min_rating)
    if (filters.food_type) params.food_type = filters.food_type

    const { data } = await apiClient.get('/api/restaurants', { params })
    return data
  },

  async getById(id) {
    const { data } = await apiClient.get(`/api/restaurants/${id}`)
    return data
  },

  async create(payload) {
    const { data } = await apiClient.post('/api/restaurants', payload)
    return data
  },

  async health() {
    const { data } = await apiClient.get('/health')
    return data
  },
}

export const placesApi = {
  async search(params = {}) {
    const cleanParams = {}
    if (params.query?.trim()) cleanParams.query = params.query.trim()
    if (params.location?.trim()) cleanParams.location = params.location.trim()
    if (params.latitude != null) cleanParams.latitude = params.latitude
    if (params.longitude != null) cleanParams.longitude = params.longitude
    if (params.radius) cleanParams.radius = params.radius
    if (params.cuisine?.trim()) cleanParams.cuisine = params.cuisine.trim()
    if (params.page_size) cleanParams.page_size = params.page_size
    if (params.page_token) cleanParams.page_token = params.page_token

    const { data } = await apiClient.get('/api/places/search', { params: cleanParams })
    return data
  },

  getPhotoUrl(photoName, maxWidth = 600) {
    return `${API_BASE_URL}/api/places/photo?name=${encodeURIComponent(photoName)}&max_width=${maxWidth}`
  },

  async autocomplete(input) {
    const { data } = await apiClient.get('/api/places/autocomplete', {
      params: { input },
    })
    return data.suggestions || []
  },

  async getDetails(placeId) {
    const { data } = await apiClient.get(`/api/places/${encodeURIComponent(placeId)}`)
    return data
  },
}

export default apiClient
