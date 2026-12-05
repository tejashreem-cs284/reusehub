// Keep these lists in sync with backend util/Catalog.java
export const CATEGORIES = [
  { value: 'Books', icon: '📚' },
  { value: 'Furniture', icon: '🪑' },
  { value: 'Electronics', icon: '🔌' },
  { value: 'Accessories', icon: '🎒' },
  { value: 'Clothing', icon: '🧥' },
  { value: 'Kitchen', icon: '🍳' },
  { value: 'Sports', icon: '🏸' },
  { value: 'Stationery', icon: '✏️' },
  { value: 'Toys', icon: '🧩' },
  { value: 'Other', icon: '📦' },
]

export const CONDITIONS = ['New', 'Like New', 'Good', 'Fair']

export const TYPES = [
  { value: 'DONATE', label: 'Free', verb: 'Donate' },
  { value: 'SELL', label: 'For sale', verb: 'Sell' },
  { value: 'EXCHANGE', label: 'Exchange', verb: 'Exchange' },
]

export const ITEM_STATUSES = [
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'RESERVED', label: 'Reserved' },
  { value: 'COMPLETED', label: 'Given away / sold' },
  { value: 'UNAVAILABLE', label: 'Hidden' },
]

export const categoryIcon = (category) =>
  CATEGORIES.find((c) => c.value === category)?.icon || '📦'

export const typeLabel = (type) => TYPES.find((t) => t.value === type)?.label || type
