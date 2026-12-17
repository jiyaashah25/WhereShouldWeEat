import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import LocationSelector from '../components/LocationSelector'

const CUISINE_SHORTCUTS = [
  'Italian',
  'Japanese',
  'Indian',
  'Mexican',
  'Mediterranean',
  'Thai',
  'Korean',
  'French',
  'American',
  'Vietnamese',
]

const POPULAR_CITIES = [
  'Mumbai, India',
  'London, UK',
  'Tokyo, Japan',
  'Paris, France',
  'New York, USA',
  'Sydney, Australia',
]

export default function HomePage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedLocation, setSelectedLocation] = useState('')
  const navigate = useNavigate()

  function handleSearchSubmit(e) {
    e.preventDefault()
    const params = new URLSearchParams()
    if (searchTerm.trim()) params.set('search', searchTerm.trim())
    if (selectedLocation.trim()) params.set('location', selectedLocation.trim())
    const qs = params.toString()
    navigate(qs ? `/discover?${qs}` : '/discover')
  }

  function handleSelectLocation(loc) {
    setSelectedLocation(loc)
    navigate(`/discover?location=${encodeURIComponent(loc)}`)
  }

  function handleUseCoordinates({ latitude, longitude }) {
    navigate(`/discover?lat=${latitude}&lng=${longitude}`)
  }

  return (
    <div>
      <section className="hero">
        <div className="container">
          <div className="hero-card">
            <div>
              <span className="hero-eyebrow">Worldwide Restaurant Discovery</span>
              <h1>Where Should We Eat?</h1>
              <p className="hero-subtitle">
                Discover restaurants anywhere in the world — from Mumbai and
                London to Tokyo and Paris — and end the dinner debate in seconds.
              </p>

              <LocationSelector
                locationLabel={selectedLocation}
                onSelectLocation={handleSelectLocation}
                onUseCoordinates={handleUseCoordinates}
              />

              <form className="hero-search" onSubmit={handleSearchSubmit} style={{ marginTop: '1rem' }}>
                <input
                  type="text"
                  placeholder="Search by restaurant name or craving..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  aria-label="Search restaurants"
                />
                <button type="submit" className="btn btn-primary">
                  Search
                </button>
              </form>

              <div className="hero-actions">
                <Link to="/discover" className="btn btn-primary">
                  Explore Restaurants
                </Link>
                <Link to="/discover?surprise=1" className="btn btn-accent">
                  ✦ Surprise Me
                </Link>
              </div>
            </div>

            <div className="hero-visual">
              <img
                src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1000&q=80"
                alt="Warmly lit restaurant dining room"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <h2>Explore Popular Cities</h2>
              <p className="section-sub">Pick a city to browse live restaurants right away.</p>
            </div>
          </div>
          <div className="cuisine-grid">
            {POPULAR_CITIES.map((city) => (
              <button
                key={city}
                type="button"
                className="cuisine-pill"
                onClick={() => handleSelectLocation(city)}
              >
                {city}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <h2>Browse by Cuisine</h2>
              <p className="section-sub">Jump straight into what you are craving tonight.</p>
            </div>
          </div>
          <div className="cuisine-grid">
            {CUISINE_SHORTCUTS.map((cuisine) => (
              <button
                key={cuisine}
                type="button"
                className="cuisine-pill"
                onClick={() => navigate(`/discover?cuisine=${encodeURIComponent(cuisine)}`)}
              >
                {cuisine}
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
