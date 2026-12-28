// 24 blasons locaux pour l'application familiale privée.
// Sources et restrictions : ATTRIBUTION.md et public/logos/ATTRIBUTION.md.
// Ne pas déployer ces fichiers sans approbation explicite et revue des droits.
const CREST_FILES = {
  ARG: 'ARG.svg', AUS: 'AUS.svg', CAN: 'CAN.svg', CHI: 'CHI.png',
  ENG: 'ENG.svg', FIJ: 'FIJ.svg', FRA: 'FRA.svg', GEO: 'GEO.svg',
  HKG: 'HKG.svg', IRE: 'IRE.svg', ITA: 'ITA.svg', JAP: 'JAP.svg',
  NZL: 'NZL.svg', ROM: 'ROM.png', SCO: 'SCO.svg', RSA: 'RSA.svg',
  ESP: 'ESP.svg', TON: 'TON.png', USA: 'USA.png', URU: 'URU.png',
  WAL: 'WAL.svg', POR: 'POR.png', SAM: 'SAM.png', ZIM: 'ZIM.png',
}

const NAVY_BACKING = new Set(['GEO', 'SCO', 'URU'])

export const LOGO_CODES = new Set(Object.keys(CREST_FILES))

export function logoUrl(code) {
  const file = CREST_FILES[code]
  return file ? `/logos/${file}` : null
}

export function logoBacking(code) {
  if (!LOGO_CODES.has(code)) return null
  return NAVY_BACKING.has(code) ? '#13294b' : '#ffffff'
}
