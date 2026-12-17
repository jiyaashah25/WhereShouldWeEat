import { useEffect, useState } from 'react'
import { placesApi } from '../services/api'

export default function LocationSelector({
  locationLabel,
  onSelectLocation,
  onUseCoordinates,
}) {
  const [input, setInput] = useState(locationLabel || '')
  const [suggestions, setSuggestions] = useState([])
  const [geoError, setGeoError] = useState('')
  const [locating, setLocating] = useState(false)

  useEffect(() => {
    setInput(locationLabel || '')
  }, [locationLabel])

  useEffect(() => {
    const trimmed = input.trim()
    if (trimmed.length < 3 || trimmed === locationLabel) {
      setSuggestions([])
      return
    }

    const timer = setTimeout(async () => {
      try {
        const items = await placesApi.autocomplete(trimmed)
        setSuggestions(items.slice(0, 5))
      } catch {
        setSuggestions([])
      }
    }, 450)

    return () => clearTimeout(timer)
  }, [input, locationLabel])

  function handleSubmit(e) {
    e.preventDefault()
    const trimmed = input.trim()
    if (!trimmed) return
    setSuggestions([])
    setGeoError('')
    onSelectLocation(trimmed)
  }

  function handlePickSuggestion(desc) {
    setInput(desc)
    setSuggestions([])
    setGeoError('')
    onSelectLocation(desc)
  }

  function handleUseMyLocation() {
    setGeoError('')
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser. Please enter a city or area.')
      return
    }

    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false)
        onUseCoordinates({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        })
      },
      () => {
        setLocating(false)
        setGeoError('Location permission denied or unavailable. Please enter a city, area, or country manually.')
      },
      { timeout: 8000 }
    )
  }

  return (
    <div className="location-selector">
      <form className="location-form" onSubmit={handleSubmit}>
        <div className="location-input-wrap">
          <input
            type="text"
            className="input"
            placeholder="Enter city, area, or country (e.g. Mumbai, London, Tokyo)..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-label="Enter location"
          />
          {suggestions.length > 0 && (
            <ul className="autocomplete-list" role="listbox">
              {suggestions.map((item) => (
                <li key={item.place_id || item.description}>
                  <button
                    type="button"
                    className="autocomplete-item"
                    onClick={() => handlePickSuggestion(item.description)}
                  >
                    {item.description}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <button type="submit" className="btn btn-primary">
          Set Location
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleUseMyLocation}
          disabled={locating}
        >
          {locating ? 'Locating...' : 'Use My Location'}
        </button>
      </form>
      {geoError && <p className="card-meta" style={{ color: 'var(--non-veg)', marginTop: '0.45rem' }}>{geoError}</p>}
    </div>
  )
}
