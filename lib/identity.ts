// Ephemeral identity generator - fun, privacy-preserving anonymous names
const adjectives = [
  'Blue', 'Red', 'Green', 'Silver', 'Golden', 'Neon', 'Midnight', 'Amber',
  'Cobalt', 'Crimson', 'Teal', 'Violet', 'Indigo', 'Coral', 'Sage', 'Rust',
  'Slate', 'Olive', 'Mauve', 'Ochre', 'Scarlet', 'Azure', 'Ivory', 'Onyx',
]

const nouns = [
  'Jacket', 'Hat', 'Runner', 'Cyclist', 'Wanderer', 'Explorer', 'Nomad',
  'Traveller', 'Dreamer', 'Maker', 'Thinker', 'Stroller', 'Adventurer',
  'Drifter', 'Roamer', 'Wayfarer', 'Pilgrim', 'Scout', 'Pioneer', 'Seeker',
  'Walker', 'Rider', 'Climber', 'Skater', 'Dancer', 'Reader', 'Artist',
]

export function generateAnonymousName(): string {
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)]
  const noun = nouns[Math.floor(Math.random() * nouns.length)]
  return `${adj} ${noun}`
}

const USER_KEY = 'pulse_user_id'
const USER_NAME_KEY = 'pulse_user_name'

export function getStoredUserId(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(USER_KEY)
}

export function storeUserId(id: string): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(USER_KEY, id)
}

export function getStoredUserName(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(USER_NAME_KEY)
}

export function storeUserName(name: string): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(USER_NAME_KEY, name)
}

export function clearStoredUser(): void {
  if (typeof window === 'undefined') return
  localStorage.removeItem(USER_KEY)
  localStorage.removeItem(USER_NAME_KEY)
}

// Fuzzy location: adds ±100-200m of noise for privacy
export function fuzzyLocation(lat: number, lng: number): { lat: number; lng: number } {
  const noiseMeters = 150
  const latNoise = (Math.random() - 0.5) * 2 * (noiseMeters / 111320)
  const lngNoise = (Math.random() - 0.5) * 2 * (noiseMeters / (111320 * Math.cos(lat * Math.PI / 180)))
  return { lat: lat + latNoise, lng: lng + lngNoise }
}

// Calculate distance between two lat/lng points in meters
export function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLng = (lng2 - lng1) * Math.PI / 180
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

// Cluster nearby presence signals (client-side, 150m radius)
export function clusterPresence<T extends { lat: number; lng: number; activity_type: string; activity_emoji: string }>(
  signals: T[],
  radiusMeters = 150
): Array<{ activity_type: string; activity_emoji: string; lat: number; lng: number; count: number; items: T[] }> {
  const clusters: Array<{ activity_type: string; activity_emoji: string; lat: number; lng: number; count: number; items: T[] }> = []
  const used = new Set<number>()

  for (let i = 0; i < signals.length; i++) {
    if (used.has(i)) continue
    const group: T[] = [signals[i]]
    used.add(i)

    for (let j = i + 1; j < signals.length; j++) {
      if (used.has(j)) continue
      if (
        signals[i].activity_type === signals[j].activity_type &&
        distanceMeters(signals[i].lat, signals[i].lng, signals[j].lat, signals[j].lng) <= radiusMeters
      ) {
        group.push(signals[j])
        used.add(j)
      }
    }

    // Centroid of cluster
    const lat = group.reduce((s, p) => s + p.lat, 0) / group.length
    const lng = group.reduce((s, p) => s + p.lng, 0) / group.length
    clusters.push({ activity_type: signals[i].activity_type, activity_emoji: signals[i].activity_emoji, lat, lng, count: group.length, items: group })
  }

  return clusters
}
