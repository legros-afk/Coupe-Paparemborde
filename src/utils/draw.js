import { PAYS } from '../data/countries.js'

const validCodes = new Set(PAYS.map(p => p.code))

function shuffle(items, random) {
  const deck = [...items]
  for (let i = deck.length - 1; i > 0; i--) {
    const value = random()
    if (!Number.isFinite(value) || value < 0 || value >= 1) throw new RangeError('Aléa invalide')
    const j = Math.floor(value * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}

export function createDraw(codes, uids, random = Math.random) {
  if (!Array.isArray(uids) || !uids.length || new Set(uids).size !== uids.length ||
      !uids.every(id => typeof id === 'string' && id.trim())) {
    throw new TypeError('Liste de membres invalide')
  }
  if (!Array.isArray(codes) || new Set(codes).size !== codes.length ||
      !codes.every(code => validCodes.has(code))) {
    throw new TypeError('Sélection de pays invalide')
  }
  const perPerson = Math.floor(codes.length / uids.length)
  if (!perPerson) throw new RangeError('Pas assez de pays sélectionnés')

  const deck = shuffle(codes, random)
  const assignments = shuffle(uids, random).map((uid, i) => ({
    uid,
    countryCodes: deck.slice(i * perPerson, (i + 1) * perPerson).sort(),
  }))
  return { assignments, leftovers: deck.slice(perPerson * uids.length) }
}
