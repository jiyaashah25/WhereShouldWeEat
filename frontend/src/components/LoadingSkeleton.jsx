export default function LoadingSkeleton({ count = 6 }) {
  return (
    <div className="restaurant-grid" aria-busy="true" aria-label="Loading restaurants">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="skeleton-card">
          <div className="skeleton-shimmer" style={{ height: '180px' }} />
          <div style={{ padding: '1.15rem', display: 'grid', gap: '0.65rem' }}>
            <div className="skeleton-shimmer" style={{ height: '22px', width: '70%', borderRadius: '6px' }} />
            <div className="skeleton-shimmer" style={{ height: '16px', width: '50%', borderRadius: '6px' }} />
            <div className="skeleton-shimmer" style={{ height: '20px', width: '35%', borderRadius: '999px' }} />
          </div>
        </div>
      ))}
    </div>
  )
}
