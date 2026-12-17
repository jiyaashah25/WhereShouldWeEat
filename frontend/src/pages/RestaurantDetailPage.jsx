import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { placesApi, restaurantApi, getErrorMessage } from '../services/api'

export default function RestaurantDetailPage({ source = 'mongodb' }) {
  const { id, placeId } = useParams()
  const [item, setItem] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function loadDetail() {
      try {
        setLoading(true)
        const data =
          source === 'google'
            ? await placesApi.getDetails(placeId)
            : await restaurantApi.getById(id)
        if (active) {
          setItem(data)
          setError('')
        }
      } catch (err) {
        if (active) setError(getErrorMessage(err))
      } finally {
        if (active) setLoading(false)
      }
    }
    loadDetail()
    return () => {
      active = false
    }
  }, [id, placeId, source])

  if (loading) {
    return (
      <div className="section">
        <div className="container">
          <div className="skeleton-card" style={{ height: '360px' }}>
            <div className="skeleton-shimmer" style={{ height: '100%' }} />
          </div>
        </div>
      </div>
    )
  }

  if (error || !item) {
    return (
      <div className="section">
        <div className="container">
          <div className="state-box">
            <h3>Could not load restaurant</h3>
            <p>{error || 'Restaurant not found.'}</p>
            <Link to="/discover" className="btn btn-primary" style={{ marginTop: '1rem' }}>
              ← Back to Discovery
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const isGoogle = source === 'google' || item.source === 'google_places'

  return (
    <div className="section">
      <div className="container">
        <Link to="/discover" className="btn btn-secondary">
          ← Back to Discovery
        </Link>

        <article className="detail-card">
          {!isGoogle && item.image_url && (
            <img className="detail-hero" src={item.image_url} alt={item.name} />
          )}
          {isGoogle && item.photos?.length > 0 && (
            <img
              className="detail-hero"
              src={placesApi.getPhotoUrl(item.photos[0].name, 1000)}
              alt={item.name}
              loading="lazy"
            />
          )}

          <div className="detail-content">
            <div className="card-title-row" style={{ marginBottom: '0.75rem' }}>
              <div>
                <h1>{item.name}</h1>
                <p className="card-meta" style={{ fontSize: '1rem', marginTop: '0.3rem' }}>
                  {item.cuisine}
                  {item.location ? ` • ${item.location}` : ''}
                </p>
              </div>
              {item.food_type && (
                <span className={`food-badge ${item.food_type}`}>{item.food_type}</span>
              )}
            </div>

            {item.description && (
              <p style={{ fontSize: '1.05rem', maxWidth: '72ch' }}>{item.description}</p>
            )}

            <div className="detail-meta-grid">
              <div className="detail-meta-item">
                <span>Rating</span>
                <strong>
                  {item.rating != null ? `★ ${Number(item.rating).toFixed(1)} / 5.0` : 'Not rated'}
                </strong>
              </div>
              {isGoogle ? (
                <>
                  <div className="detail-meta-item">
                    <span>Reviews</span>
                    <strong>{item.user_rating_count ?? 'Unavailable'}</strong>
                  </div>
                  <div className="detail-meta-item">
                    <span>Status</span>
                    <strong>{item.business_status || 'Unavailable'}</strong>
                  </div>
                  <div className="detail-meta-item">
                    <span>Price</span>
                    <strong>Price unavailable</strong>
                  </div>
                </>
              ) : (
                <>
                  <div className="detail-meta-item">
                    <span>Price Range</span>
                    <strong>{item.price_range}</strong>
                  </div>
                  <div className="detail-meta-item">
                    <span>Average Cost</span>
                    <strong>${Number(item.average_cost).toFixed(2)}</strong>
                  </div>
                  <div className="detail-meta-item">
                    <span>Opening Hours</span>
                    <strong>{item.opening_hours}</strong>
                  </div>
                </>
              )}
              <div className="detail-meta-item" style={{ gridColumn: '1 / -1' }}>
                <span>Address</span>
                <strong>{item.address}</strong>
              </div>
            </div>

            {isGoogle && item.photos?.length > 1 && (
              <div className="detail-gallery">
                {item.photos.slice(1, 4).map((photo) => (
                  <figure key={photo.name} className="detail-gallery-item">
                    <img
                      src={placesApi.getPhotoUrl(photo.name, 600)}
                      alt={item.name}
                      loading="lazy"
                    />
                    {photo.author_attributions?.[0]?.display_name && (
                      <figcaption className="card-meta" style={{ fontSize: '0.78rem', marginTop: '0.3rem' }}>
                        Photo: {photo.author_attributions[0].display_name}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            )}

            {isGoogle && item.google_maps_uri && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <a
                  href={item.google_maps_uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary"
                >
                  Open in Google Maps ↗
                </a>
                <span className="card-meta">Powered by Google</span>
              </div>
            )}
          </div>
        </article>
      </div>
    </div>
  )
}
