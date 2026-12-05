const LABELS = {
  AVAILABLE: 'Available',
  RESERVED: 'Reserved',
  COMPLETED: 'Given away',
  UNAVAILABLE: 'Hidden',
  PENDING: 'Pending',
  ACCEPTED: 'Accepted',
  REJECTED: 'Declined',
  CANCELLED: 'Cancelled',
}

export default function StatusBadge({ status }) {
  return <span className={`status status-${String(status).toLowerCase()}`}>{LABELS[status] || status}</span>
}
