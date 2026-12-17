import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { restaurantApi, getErrorMessage } from '../services/api'

const INITIAL_FORM = {
  name: '',
  description: '',
  cuisine: '',
  location: '',
  address: '',
  price_range: '$$',
  average_cost: '',
  rating: '4.5',
  food_type: 'veg',
  image_url: '',
  opening_hours: '',
}

export default function AddRestaurantPage() {
  const [form, setForm] = useState(INITIAL_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const navigate = useNavigate()

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  function validateForm() {
    if (!form.name.trim()) return 'Restaurant name is required.'
    if (!form.cuisine.trim()) return 'Cuisine is required.'
    if (!form.location.trim()) return 'Location is required.'
    if (!form.address.trim()) return 'Address is required.'
    if (!form.description.trim()) return 'Description is required.'
    if (!form.opening_hours.trim()) return 'Opening hours are required.'
    const cost = Number(form.average_cost)
    if (!cost || cost <= 0) return 'Average cost must be greater than 0.'
    const rating = Number(form.rating)
    if (Number.isNaN(rating) || rating < 0 || rating > 5) {
      return 'Rating must be between 0 and 5.'
    }
    if (!form.image_url.startsWith('http://') && !form.image_url.startsWith('https://')) {
      return 'Image URL must start with http:// or https://.'
    }
    return ''
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSuccess('')

    const validationError = validateForm()
    if (validationError) {
      setError(validationError)
      return
    }

    try {
      setSubmitting(true)
      const created = await restaurantApi.create({
        ...form,
        average_cost: Number(form.average_cost),
        rating: Number(form.rating),
      })
      setSuccess(`"${created.name}" was added! Redirecting...`)
      setTimeout(() => navigate(`/restaurants/${created.id}`), 900)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="section">
      <div className="container">
        <div className="form-card">
          <div className="section-header" style={{ marginBottom: '1.25rem' }}>
            <div>
              <h1>Add a Restaurant</h1>
              <p className="section-sub">
                Share a favorite local spot with the community.
              </p>
            </div>
            <Link to="/discover" className="btn btn-secondary">
              Cancel
            </Link>
          </div>

          {error && <div className="error-banner">{error}</div>}
          {success && <div className="success-banner">{success}</div>}

          <form onSubmit={handleSubmit} className="form-grid" noValidate>
            <div className="field-group">
              <label htmlFor="name">Restaurant Name *</label>
              <input
                id="name"
                className="input"
                type="text"
                placeholder="e.g. Casa Verde"
                value={form.name}
                onChange={(e) => handleChange('name', e.target.value)}
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="cuisine">Cuisine *</label>
              <input
                id="cuisine"
                className="input"
                type="text"
                placeholder="e.g. Italian, Japanese"
                value={form.cuisine}
                onChange={(e) => handleChange('cuisine', e.target.value)}
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="location">Neighborhood / Location *</label>
              <input
                id="location"
                className="input"
                type="text"
                placeholder="e.g. Downtown"
                value={form.location}
                onChange={(e) => handleChange('location', e.target.value)}
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="address">Full Address *</label>
              <input
                id="address"
                className="input"
                type="text"
                placeholder="e.g. 123 Main St, Downtown"
                value={form.address}
                onChange={(e) => handleChange('address', e.target.value)}
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="price_range">Price Range *</label>
              <select
                id="price_range"
                className="select"
                value={form.price_range}
                onChange={(e) => handleChange('price_range', e.target.value)}
              >
                <option value="$">$ (Budget)</option>
                <option value="$$">$$ (Moderate)</option>
                <option value="$$$">$$$ (Upscale)</option>
                <option value="$$$$">$$$$ (Fine Dining)</option>
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="average_cost">Average Cost ($) *</label>
              <input
                id="average_cost"
                className="input"
                type="number"
                min="1"
                step="0.5"
                placeholder="e.g. 25"
                value={form.average_cost}
                onChange={(e) => handleChange('average_cost', e.target.value)}
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="rating">Rating (0 – 5) *</label>
              <input
                id="rating"
                className="input"
                type="number"
                min="0"
                max="5"
                step="0.1"
                value={form.rating}
                onChange={(e) => handleChange('rating', e.target.value)}
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="food_type">Food Preference *</label>
              <select
                id="food_type"
                className="select"
                value={form.food_type}
                onChange={(e) => handleChange('food_type', e.target.value)}
              >
                <option value="veg">Veg</option>
                <option value="non-veg">Non-Veg</option>
                <option value="vegan">Vegan</option>
              </select>
            </div>

            <div className="field-group form-full">
              <label htmlFor="opening_hours">Opening Hours *</label>
              <input
                id="opening_hours"
                className="input"
                type="text"
                placeholder="e.g. 11:00 AM - 10:00 PM"
                value={form.opening_hours}
                onChange={(e) => handleChange('opening_hours', e.target.value)}
                required
              />
            </div>

            <div className="field-group form-full">
              <label htmlFor="image_url">Image URL *</label>
              <input
                id="image_url"
                className="input"
                type="url"
                placeholder="https://images.unsplash.com/..."
                value={form.image_url}
                onChange={(e) => handleChange('image_url', e.target.value)}
                required
              />
            </div>

            <div className="field-group form-full">
              <label htmlFor="description">Description *</label>
              <textarea
                id="description"
                className="textarea"
                rows="3"
                placeholder="What makes this place special?"
                value={form.description}
                onChange={(e) => handleChange('description', e.target.value)}
                required
              />
            </div>

            <div className="form-full" style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Adding Restaurant...' : 'Add Restaurant'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
