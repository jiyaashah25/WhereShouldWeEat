import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { placesApi, restaurantApi, getErrorMessage } from '../services/api'
import { getCurrencyForLocation } from '../utils/currency'
import LocationSelector from '../components/LocationSelector'
import LoadingSkeleton from '../components/LoadingSkeleton'

export default function DiscoverPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [locationText, setLocationText] = useState(() => searchParams.get('location') || '')
  const [coords, setCoords] = useState(() => {
    const lat = searchParams.get('lat')
    const lng = searchParams.get('lng')
    return lat && lng ? { latitude: Number(lat), longitude: Number(lng) } : null
  })

  const [search, setSearch] = useState(() => searchParams.get('search') || '')
  const [cuisine, setCuisine] = useState(() => searchParams.get('cuisine') || '')
  const [minRating, setMinRating] = useState(() => searchParams.get('min_rating') || '')
  const [sortBy, setSortBy] = useState('rating-desc')

  const [places, setPlaces] = useState([])
  const [nextPageToken, setNextPageToken] = useState(null)
  const [loadingMore, setLoadingMore] = useState(false)
  const [communityRestaurants, setCommunityRestaurants] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [surprisePick, setSurprisePick] = useState(null)

  const surpriseMode = searchParams.get('surprise') === '1'
  const currency = getCurrencyForLocation(locationText)
  const hasLocation = Boolean(locationText.trim() || coords)

  useEffect(() => {
    let active = true
    async function loadCommunity() {
      try {
        const data = await restaurantApi.getAll({
          search,
          cuisine,
          location: locationText,
          min_rating: minRating,
        })
        if (active) setCommunityRestaurants(data)
      } catch {
        if (active) setCommunityRestaurants([])
      }
    }
    loadCommunity()
    return () => {
      active = false
    }
  }, [search, cuisine, locationText, minRating])

  useEffect(() => {
    if (!hasLocation) {
      setPlaces([])
      setLoading(false)
      return
    }

    let active = true
    const timer = setTimeout(async () => {
      try {
        setLoading(true)
        setError('')
        const data = await placesApi.search({
          query: search,
          location: locationText,
          latitude: coords?.latitude,
          longitude: coords?.longitude,
          cuisine,
          page_size: 20,
        })
        if (active) {
          setPlaces(data.results || [])
          setNextPageToken(data.next_page_token || null)
        }
      } catch (err) {
        if (active) {
          setPlaces([])
          setNextPageToken(null)
          setError(getErrorMessage(err))
        }
      } finally {
        if (active) setLoading(false)
      }
    }, 300)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [hasLocation, locationText, coords, search, cuisine])

  function updateParams(nextLoc, nextCoords, nextSearch, nextCuisine, nextRating) {
    const params = new URLSearchParams()
    if (nextLoc) params.set('location', nextLoc)
    if (nextCoords) {
      params.set('lat', String(nextCoords.latitude))
      params.set('lng', String(nextCoords.longitude))
    }
    if (nextSearch) params.set('search', nextSearch)
    if (nextCuisine) params.set('cuisine', nextCuisine)
    if (nextRating) params.set('min_rating', nextRating)
    setSearchParams(params, { replace: true })
  }

  function handleSelectLocation(loc) {
    setLocationText(loc)
    setCoords(null)
    setSurprisePick(null)
    updateParams(loc, null, search, cuisine, minRating)
  }

  function handleUseCoordinates(newCoords) {
    setCoords(newCoords)
    setLocationText('')
    setSurprisePick(null)
    updateParams('', newCoords, search, cuisine, minRating)
  }

  function handleClearFilters() {
    setSearch('')
    setCuisine('')
    setMinRating('')
    setSurprisePick(null)
    updateParams(locationText, coords, '', '', '')
  }

  const filteredPlaces = useMemo(() => {
    let list = [...places]
    if (minRating) {
      const min = Number(minRating)
      list = list.filter((p) => (p.rating ?? 0) >= min)
    }
    if (sortBy === 'rating-desc') {
      list.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    } else if (sortBy === 'name-asc') {
      list.sort((a, b) => a.name.localeCompare(b.name))
    }
    return list
  }, [places, minRating, sortBy])

  function handleSurpriseMe() {
    const pool = filteredPlaces.length > 0 ? filteredPlaces : communityRestaurants
    if (pool.length === 0) return
    const pick = pool[Math.floor(Math.random() * pool.length)]
    setSurprisePick(pick)
  }

  async function handleLoadMore() {
    if (!nextPageToken || loadingMore) return
    try {
      setLoadingMore(true)
      const data = await placesApi.search({
        query: search,
        location: locationText,
        latitude: coords?.latitude,
        longitude: coords?.longitude,
        cuisine,
        page_size: 20,
        page_token: nextPageToken,
      })
      const incoming = data.results || []
      setPlaces((prev) => {
        const seen = new Set(prev.map((p) => p.place_id))
        const unique = incoming.filter((p) => !seen.has(p.place_id))
        return [...prev, ...unique]
      })
      setNextPageToken(data.next_page_token || null)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoadingMore(false)
    }
  }

  return (
    <div className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <h1>Discover Restaurants</h1>
            <p className="section-sub">
              {locationText
                ? `Showing results in ${locationText} (${currency.code} ${currency.symbol})`
                : coords
                  ? `Showing results near your current location (${coords.latitude.toFixed(3)}, ${coords.longitude.toFixed(3)})`
                  : 'Select a city, area, country, or use your current location to discover restaurants.'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-accent"
              onClick={handleSurpriseMe}
              disabled={filteredPlaces.length === 0 && communityRestaurants.length === 0}
            >
              ✦ Surprise Me
            </button>
            <Link to="/add" className="btn btn-primary">
              + Add Restaurant
            </Link>
          </div>
        </div>

        <div className="filter-panel">
          <div style={{ marginBottom: '1rem' }}>
            <LocationSelector
              locationLabel={locationText}
              onSelectLocation={handleSelectLocation}
              onUseCoordinates={handleUseCoordinates}
            />
          </div>

          <div className="filter-grid">
            <div className="field-group">
              <label htmlFor="discover-search">Restaurant Name / Keyword</label>
              <input
                id="discover-search"
                className="input"
                type="text"
                placeholder="e.g. Pizza, Ramen, Cafe..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  updateParams(locationText, coords, e.target.value, cuisine, minRating)
                }}
              />
            </div>

            <div className="field-group">
              <label htmlFor="discover-cuisine">Cuisine</label>
              <input
                id="discover-cuisine"
                className="input"
                type="text"
                placeholder="e.g. Indian, Italian, Sushi"
                value={cuisine}
                onChange={(e) => {
                  setCuisine(e.target.value)
                  updateParams(locationText, coords, search, e.target.value, minRating)
                }}
              />
            </div>

            <div className="field-group">
              <label htmlFor="discover-rating">Min Rating</label>
              <select
                id="discover-rating"
                className="select"
                value={minRating}
                onChange={(e) => {
                  setMinRating(e.target.value)
                  updateParams(locationText, coords, search, cuisine, e.target.value)
                }}
              >
                <option value="">Any Rating</option>
                <option value="4.0">4.0+ ★</option>
                <option value="4.5">4.5+ ★</option>
                <option value="4.7">4.7+ ★</option>
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="discover-sort">Sort By</label>
              <select
                id="discover-sort"
                className="select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="rating-desc">Highest Rated</option>
                <option value="name-asc">Name (A–Z)</option>
              </select>
            </div>
          </div>

          <div className="filter-actions">
            <span className="card-meta">
              {loading
                ? 'Searching worldwide...'
                : `${filteredPlaces.length} live places${communityRestaurants.length ? ` + ${communityRestaurants.length} community spots` : ''}`}
            </span>
            {(search || cuisine || minRating) && (
              <button type="button" className="btn btn-secondary" onClick={handleClearFilters}>
                Clear Filters
              </button>
            )}
          </div>
        </div>

        {(surprisePick || surpriseMode) && surprisePick && (
          <div className="success-banner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <span>
              <strong>Surprise Pick:</strong> {surprisePick.name} ({surprisePick.cuisine})
            </span>
            <Link
              to={surprisePick.place_id ? `/places/${surprisePick.place_id}` : `/restaurants/${surprisePick.id}`}
              className="btn btn-primary"
            >
              View Pick →
            </Link>
          </div>
        )}

        {error && <div className="error-banner">{error}</div>}

        {!hasLocation ? (
          <div className="state-box">
            <h3>Choose a location to discover restaurants</h3>
            <p>
              Enter any city, area, or country above (such as Mumbai, London, Tokyo,
              or Paris) or click &ldquo;Use My Location&rdquo;.
            </p>
          </div>
        ) : loading ? (
          <LoadingSkeleton count={6} />
        ) : filteredPlaces.length === 0 && communityRestaurants.length === 0 ? (
          <div className="state-box">
            <h3>No restaurants found</h3>
            <p>Try a different search term, cuisine, or location.</p>
          </div>
        ) : (
          <>
            {filteredPlaces.length > 0 && (
              <>
                <div className="restaurant-grid">
                  {filteredPlaces.map((place) => {
                    const primaryPhoto = place.photos?.[0]
                    const author = primaryPhoto?.author_attributions?.[0]?.display_name
                    return (
                      <Link
                        key={place.place_id}
                        to={`/places/${place.place_id}`}
                        className="restaurant-card"
                      >
                        <div className="card-image-wrap">
                          {primaryPhoto ? (
                            <img
                              src={placesApi.getPhotoUrl(primaryPhoto.name, 600)}
                              alt={place.name}
                              loading="lazy"
                            />
                          ) : (
                            <div className="photo-placeholder">
                              <span>{place.cuisine || 'Restaurant'}</span>
                            </div>
                          )}
                          {place.rating != null && (
                            <span className="card-rating-badge">
                              ★ {Number(place.rating).toFixed(1)}
                              {place.user_rating_count ? ` (${place.user_rating_count})` : ''}
                            </span>
                          )}
                        </div>
                        <div className="card-body">
                          <div className="card-title-row">
                            <h3>{place.name}</h3>
                            {place.open_now != null && (
                              <span className={`food-badge ${place.open_now ? 'veg' : 'non-veg'}`}>
                                {place.open_now ? 'Open' : 'Closed'}
                              </span>
                            )}
                          </div>
                          <p className="card-meta">{place.cuisine}</p>
                          <p className="card-meta">{place.address}</p>
                          <div className="card-footer">
                            <span className="card-meta">
                              {place.price_level ? place.price_level.replace('PRICE_LEVEL_', '') : 'Price unavailable'}
                            </span>
                            {author && (
                              <span className="card-meta" style={{ fontSize: '0.78rem' }}>
                                Photo: {author}
                              </span>
                            )}
                          </div>
                        </div>
                      </Link>
                    )
                  })}
                </div>
                {nextPageToken && (
                  <div style={{ textAlign: 'center', marginTop: '1.75rem' }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handleLoadMore}
                      disabled={loadingMore}
                    >
                      {loadingMore ? 'Loading more...' : 'Show More Restaurants'}
                    </button>
                  </div>
                )}
                <p className="card-meta" style={{ marginTop: '1rem', textAlign: 'right' }}>
                  Powered by Google
                </p>
              </>
            )}

            {communityRestaurants.length > 0 && (
              <div style={{ marginTop: '2.5rem' }}>
                <h2 style={{ marginBottom: '1rem' }}>Community-Added Restaurants</h2>
                <div className="restaurant-grid">
                  {communityRestaurants.map((r) => (
                    <Link key={r.id} to={`/restaurants/${r.id}`} className="restaurant-card">
                      <div className="card-image-wrap">
                        <img src={r.image_url} alt={r.name} loading="lazy" />
                        <span className="card-rating-badge">★ {Number(r.rating).toFixed(1)}</span>
                      </div>
                      <div className="card-body">
                        <div className="card-title-row">
                          <h3>{r.name}</h3>
                          <span className="price-tag">{r.price_range}</span>
                        </div>
                        <p className="card-meta">
                          {r.cuisine} • {r.location}
                        </p>
                        <div className="card-footer">
                          <span className={`food-badge ${r.food_type}`}>{r.food_type}</span>
                          <span className="card-meta">
                            ~{currency.symbol}{Number(r.average_cost).toFixed(0)} avg
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
