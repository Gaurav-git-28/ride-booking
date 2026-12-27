import places from '../data/places.js'

export function searchPlaces(req, res) {
  const q = String(req.query.q ?? '').trim().toLowerCase()
  const matches = places.filter((place) => place.name.toLowerCase().includes(q))
  res.json({ places: matches })
}
