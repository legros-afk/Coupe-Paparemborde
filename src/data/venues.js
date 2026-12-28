export const VENUES = Object.freeze({
  perth: { name: 'Perth Stadium', city: 'Perth' },
  'stadium-australia': { name: 'Stadium Australia', city: 'Sydney' },
  townsville: { name: 'North Queensland Stadium', city: 'Townsville' },
  docklands: { name: 'Docklands Stadium', city: 'Melbourne' },
  brisbane: { name: 'Brisbane Stadium', city: 'Brisbane' },
  adelaide: { name: 'Adelaide Oval', city: 'Adelaide' },
  'sydney-football': { name: 'Sydney Football Stadium', city: 'Sydney' },
  newcastle: { name: 'Newcastle Stadium', city: 'Newcastle' },
})

const ALIASES = Object.freeze({
  perth: ['perth stadium', 'optus stadium'],
  'stadium-australia': ['stadium australia', 'accor stadium', 'anz stadium'],
  townsville: ['north queensland stadium', 'queensland country bank stadium'],
  docklands: ['docklands stadium', 'marvel stadium', 'etihad stadium'],
  brisbane: ['brisbane stadium', 'brisbane stadium lang park', 'lang park', 'suncorp stadium'],
  adelaide: ['adelaide oval'],
  'sydney-football': ['sydney football stadium', 'allianz stadium'],
  newcastle: ['newcastle stadium', 'newcastle international sports centre', 'mcdonald jones stadium', 'hunter stadium'],
})

const CITIES = Object.freeze({
  perth: 'perth', sydney: '', townsville: 'townsville', melbourne: 'docklands',
  brisbane: 'brisbane', adelaide: 'adelaide', newcastle: 'newcastle',
})

export function normalizeVenue(value = '') {
  return String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

export function resolveVenue(stade = '', ville = '') {
  const stadium = normalizeVenue(stade)
  const city = normalizeVenue(ville)
  let key = Object.keys(ALIASES).find(candidate => ALIASES[candidate].includes(stadium))
  if (!key && city === 'sydney') {
    if (stadium.includes('football') || stadium.includes('allianz')) key = 'sydney-football'
    else if (stadium.includes('australia') || stadium.includes('accor') || stadium.includes('anz')) key = 'stadium-australia'
  }
  if (!key && !stadium && CITIES[city] && city !== 'sydney') key = CITIES[city]
  const known = key ? VENUES[key] : null
  return {
    key: key || 'generic',
    name: known?.name || String(stade || 'Stade'),
    city: known?.city || String(ville || ''),
  }
}
