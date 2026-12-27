import { PHASES } from '../constants.js'
import { PAR_CODE, nom } from '../data/countries.js'
import { isPlaceholderCode } from '../data/placeholders.js'

const STATUTS = ['PLANIFIE', 'EN_COURS', 'TERMINE']
const SCHEDULE_FIELDS = [
  'homeTeamCode', 'awayTeamCode', 'homeTeamName', 'awayTeamName',
  'phase', 'groupe', 'stade', 'ville', 'dateTimestamp',
  'wikiSourceId', 'sportsDbId', 'homePlaceholder', 'awayPlaceholder',
]

// Clé de contenu pour détecter les doublons à l'import (même affiche, même phase)
export function matchKey(m) {
  return `${m.phase}|${m.groupe || ''}|${m.homeTeamCode}|${m.awayTeamCode}`
}

function unorderedMatchKey(m) {
  const teams = [m.homeTeamCode, m.awayTeamCode].sort().join('|')
  return `${m.phase}|${m.groupe || ''}|${teams}`
}

// ID déterministe : les qualifiés conservent le même document quand leur code change.
export function matchDocId(m) {
  if (m.phase !== 'PHASE_DE_POULES' && m.wikiSourceId) {
    const source = m.wikiSourceId.normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .toUpperCase()
    return `RWC2027_${m.phase}_${source}`
  }
  return [m.phase, m.groupe || 'X', m.homeTeamCode, m.awayTeamCode].join('_')
}

// Valide et normalise un match avant écriture Firestore.
export function buildMatch(input) {
  const home = input.homeTeamCode
  const away = input.awayTeamCode
  if (!PAR_CODE[home] && !isPlaceholderCode(home)) throw new Error(`code équipe ou qualifié inconnu « ${home} »`)
  if (!PAR_CODE[away] && !isPlaceholderCode(away)) throw new Error(`code équipe ou qualifié inconnu « ${away} »`)
  if (home === away) throw new Error(`même équipe ou qualifié des deux côtés (${home})`)

  const phase = input.phase ?? 'PHASE_DE_POULES'
  if (!PHASES[phase]) {
    throw new Error(`phase inconnue « ${phase} » (valides : ${Object.keys(PHASES).join(', ')})`)
  }
  if (phase === 'PHASE_DE_POULES' && (isPlaceholderCode(home) || isPlaceholderCode(away))) {
    throw new Error('un qualifié générique ne peut pas être utilisé en phase de poules')
  }

  const statut = input.statut ?? 'PLANIFIE'
  if (!STATUTS.includes(statut)) throw new Error(`statut inconnu « ${statut} »`)

  const ts = Number(input.dateTimestamp ?? 0)
  if (!Number.isFinite(ts) || ts <= 0) throw new Error('dateTimestamp invalide')

  return {
    homeTeamCode: home,
    awayTeamCode: away,
    homeTeamName: isPlaceholderCode(home) ? nom(home) : input.homeTeamName ?? nom(home),
    awayTeamName: isPlaceholderCode(away) ? nom(away) : input.awayTeamName ?? nom(away),
    homePlaceholder: isPlaceholderCode(home),
    awayPlaceholder: isPlaceholderCode(away),
    phase,
    groupe: String(input.groupe ?? '').toUpperCase().slice(0, 1),
    stade: String(input.stade ?? '').slice(0, 160),
    ville: String(input.ville ?? '').slice(0, 100),
    dateTimestamp: ts,
    wikiSourceId: String(input.wikiSourceId ?? '').slice(0, 120),
    sportsDbId: String(input.sportsDbId ?? '').slice(0, 64),
    statut,
    homeScore: null,
    awayScore: null,
  }
}

// Retrouve aussi les anciens documents sans wikiSourceId et l'ancienne orientation NZ-AUS.
export function findExistingFixture(matches, input) {
  const fresh = buildMatch(input)
  if (fresh.wikiSourceId) {
    const bySource = matches.find(match => match.wikiSourceId === fresh.wikiSourceId)
    if (bySource) return bySource
  }
  return matches.find(match => matchKey(match) === matchKey(fresh))
    ?? matches.find(match => unorderedMatchKey(match) === unorderedMatchKey(fresh))
    ?? null
}

// Réimporter le calendrier ne doit jamais effacer un score, un statut ou un champ métier existant.
export function mergeFixtureWithExisting(input, existing = null) {
  const fresh = buildMatch(input)
  if (!existing) return { data: fresh, changed: true }

  const { id: _id, ...existingData } = existing
  const data = {
    ...existingData,
    ...fresh,
    homeScore: existingData.homeScore ?? null,
    awayScore: existingData.awayScore ?? null,
    statut: existingData.statut ?? fresh.statut,
    sportsDbId: fresh.sportsDbId || existingData.sportsDbId || '',
  }
  const changed = SCHEDULE_FIELDS.some(field => data[field] !== existingData[field])
  return { data, changed }
}

// Plan atomique et idempotent pour l'admin : les doublons dans le fichier sont fusionnés aussi.
export function planFixtureImport(matches, inputs) {
  let working = [...matches]
  return inputs.map(input => {
    const existing = findExistingFixture(working, input)
    const existingIndex = existing ? working.indexOf(existing) : -1
    const { data, changed } = mergeFixtureWithExisting(input, existing)
    const id = existing?.id ?? matchDocId(data)
    const next = { ...data, id }
    working = existingIndex >= 0
      ? working.map((match, index) => index === existingIndex ? next : match)
      : [...working, next]
    return { id, data, changed, isNew: !existing }
  })
}
