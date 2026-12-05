export default function CardSkeleton({ count = 8 }) {
  return Array.from({ length: count }, (_, i) => (
    <div className="card skeleton-card" key={i} aria-hidden="true">
      <div className="card-media skeleton" />
      <div className="card-body">
        <div className="skeleton line short" />
        <div className="skeleton line" />
        <div className="skeleton line medium" />
      </div>
    </div>
  ))
}
