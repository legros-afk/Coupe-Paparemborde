export const AVATAR_KEYS = Object.freeze(['v', 'skin', 'cut', 'hair', 'detail'])

export const SKIN_TONES = Object.freeze([
  '#ffdfc5', '#f5bc91', '#db925d', '#ae6443', '#84462e', '#603627',
])

export const HAIR_COLORS = Object.freeze({
  ink: '#32242b',
  chestnut: '#9e4220',
  gold: '#ffbd38',
  silver: '#dbd8cf',
})

export const HAIR_CUTS = Object.freeze({
  wave: 'M51 84Q32 52 59 37L49 25Q68 29 85 18L82 9Q110 16 120 28L134 18Q164 41 149 81L137 61Q116 65 99 46Q84 64 59 62Z',
  curls: 'M46 81Q24 70 39 54Q27 33 54 31Q54 10 77 19Q94 -2 113 18Q140 10 141 31Q165 30 158 52Q177 67 150 82L137 57Q119 68 109 52Q91 68 77 54Q64 67 56 59Z',
  crop: 'M48 83Q35 20 100 22Q161 20 152 83L138 56L64 53Z',
  ponytail: 'M51 84Q32 52 59 37L49 25Q68 29 85 18L82 9Q110 16 120 28L134 18Q164 41 149 81L137 61Q116 65 99 46Q84 64 59 62Z M145 48Q172 50 166 82Q161 105 145 116Q154 88 139 70Z',
  bob: 'M61 58Q80 66 98 49Q116 68 137 61L132 116Q143 128 153 116L155 91Q169 42 138 23Q100 -2 58 25Q28 42 45 91L47 116Q57 128 68 116Z',
  bare: '',
})

export const AVATAR_DETAILS = Object.freeze(['none', 'specs', 'tape'])

export const DEFAULT_AVATAR = Object.freeze({
  v: 1, skin: 2, cut: 'wave', hair: 'ink', detail: 'specs',
})

export const AVATAR_GROUPS = Object.freeze({
  skin: {
    label: 'Peau',
    labels: Object.freeze(['Porcelaine', 'Pêche', 'Miel', 'Cuivre', 'Acajou', 'Ébène']),
    values: Object.freeze([0, 1, 2, 3, 4, 5]),
  },
  cut: {
    label: 'Coupe',
    labels: Object.freeze(['Mèche', 'Boucles', 'Court', 'Queue-de-cheval', 'Carré', 'Rasé']),
    values: Object.freeze(Object.keys(HAIR_CUTS)),
  },
  hair: {
    label: 'Cheveux',
    labels: Object.freeze(['Brun', 'Roux', 'Blond', 'Gris']),
    values: Object.freeze(Object.keys(HAIR_COLORS)),
  },
  detail: {
    label: 'Détail',
    labels: Object.freeze(['Sans', 'Lunettes', 'Bandette']),
    values: AVATAR_DETAILS,
  },
})

export function parseAvatar(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const keys = Object.keys(value)
  if (keys.length !== AVATAR_KEYS.length || !AVATAR_KEYS.every(key => Object.hasOwn(value, key))) return null
  if (!Number.isInteger(value.v) || value.v !== 1) return null
  if (!Number.isInteger(value.skin) || value.skin < 0 || value.skin >= SKIN_TONES.length) return null
  if (!Object.hasOwn(HAIR_CUTS, value.cut)) return null
  if (!Object.hasOwn(HAIR_COLORS, value.hair)) return null
  if (!AVATAR_DETAILS.includes(value.detail)) return null
  return { v: 1, skin: value.skin, cut: value.cut, hair: value.hair, detail: value.detail }
}

function pick(values, random) {
  const index = Math.min(values.length - 1, Math.max(0, Math.floor(random() * values.length)))
  return values[index]
}

export function randomAvatar(random = Math.random) {
  return {
    v: 1,
    skin: pick(AVATAR_GROUPS.skin.values, random),
    cut: pick(AVATAR_GROUPS.cut.values, random),
    hair: pick(AVATAR_GROUPS.hair.values, random),
    detail: pick(AVATAR_GROUPS.detail.values, random),
  }
}
