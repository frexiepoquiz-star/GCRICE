export function formatPeso(value) {
  if (value === null || value === undefined) return null
  const hasCents = value % 1 !== 0
  return (
    '₱' +
    value.toLocaleString('en-PH', {
      minimumFractionDigits: hasCents ? 2 : 0,
      maximumFractionDigits: 2,
    })
  )
}

// Turns 'images/rice.jpg' into a path that works wherever the site is hosted.
export function imageUrl(path) {
  if (!path) return import.meta.env.BASE_URL + 'images/placeholder.svg'

  // Keep full URLs unchanged (Supabase Storage images).
  if (path.startsWith('https://') || path.startsWith('http://')) {
    return path
  }

  // Handle existing local images.
  return import.meta.env.BASE_URL + path.replace(/^\//, '')
}

export const availabilityLabels = {
  available: 'Available',
  limited: 'Limited stock',
  out: 'Out of Stock',
  unavailable: 'Out of Stock',
}
