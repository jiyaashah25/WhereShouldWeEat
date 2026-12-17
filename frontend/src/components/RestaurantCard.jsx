import { Link } from 'react-router-dom'

export default function RestaurantCard({ restaurant }) {
  return (
    <Link to={`/restaurants/${restaurant.id}`} className="restaurant-card">
      <div className="card-image-wrap">
        <img
          src={restaurant.image_url}
          alt={restaurant.name}
          loading="lazy"
        />
        <span className="card-rating-badge">★ {Number(restaurant.rating).toFixed(1)}</span>
      </div>

      <div className="card-body">
        <div className="card-title-row">
          <h3>{restaurant.name}</h3>
          <span className="price-tag">{restaurant.price_range}</span>
        </div>

        <p className="card-meta">
          {restaurant.cuisine} • {restaurant.location}
        </p>

        <div className="card-footer">
          <span className={`food-badge ${restaurant.food_type}`}>
            {restaurant.food_type}
          </span>
          <span className="card-meta">~${Number(restaurant.average_cost).toFixed(0)} avg</span>
        </div>
      </div>
    </Link>
  )
}
