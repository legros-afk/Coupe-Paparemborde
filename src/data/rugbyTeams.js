// Classic script so the standalone prototype also works over file://.
// Home-shirt art direction, not official colour specifications. See CREATIVE_BRIEF.md.
globalThis.RugbyTeams = (() => {
  const ink = '#1a1208', cream = '#faf5ec', white = '#ffffff'
  // FootyLogos.com catalogue metadata only. Never use this to load an image.
  const referenceSlugs = {
    ARG: 'argentina',
    AUS: 'australia',
    CAN: 'canada',
    CHI: 'chile',
    ENG: 'england',
    FIJ: 'fiji',
    FRA: 'france',
    GEO: 'georgia',
    HKG: 'hong-kong-china',
    IRE: 'ireland',
    ITA: 'italy',
    JAP: 'japan',
    NZL: 'new-zealand',
    ROM: 'romania',
    SCO: 'scotland',
    RSA: 'south-africa',
    ESP: 'spain',
    TON: 'tonga',
    USA: 'united-states',
    URU: 'uruguay',
    WAL: 'wales',
  }
  // Explicit local inventory, independent of catalogue and release permissions.
  const privateFormats = {
    ARG: 'svg', AUS: 'svg', CAN: 'svg', CHI: 'png', ENG: 'svg', FIJ: 'svg', FRA: 'svg',
    GEO: 'svg', HKG: 'svg', IRE: 'svg', ITA: 'svg', JAP: 'svg', NZL: 'svg', ROM: 'png',
    SCO: 'svg', RSA: 'svg', ESP: 'svg', TON: 'png', USA: 'png', URU: 'png', WAL: 'svg',
    POR: 'png', SAM: 'png', ZIM: 'png',
  }
  function team(code, name, flag, initials, primary, secondary, accent, text, outline) {
    const format = privateFormats[code]
    return { code, name, flag, initials, kit: { primary, secondary, accent, text, outline },
      crest: {
        status: format ? 'private-prototype' : 'placeholder',
        referenceSlug: referenceSlugs[code] ?? null,
        path: format ? `union-logos/${code}.${format}` : null,
      } }
  }
  const entries = [
    team('AUS', 'Australie', '🇦🇺', 'RA', '#ffc32b', '#00563b', '#ffffff', ink, ink),
    team('HKG', 'Hong Kong', '🇭🇰', 'HKCR', '#13294b', '#ffffff', '#ef3340', white, cream),
    team('NZL', 'Nouvelle-Zélande', '🇳🇿', 'NZR', '#111216', '#ffffff', '#b7bec8', white, cream),
    team('CHI', 'Chili', '🇨🇱', 'CHI', '#c52135', '#163668', '#ffffff', white, cream),
    team('RSA', 'Afrique du Sud', '🇿🇦', 'SARU', '#00543c', '#ffb81c', '#ffffff', white, cream),
    team('ITA', 'Italie', '🇮🇹', 'FIR', '#0056ae', '#ffffff', '#009246', white, cream),
    team('GEO', 'Géorgie', '🇬🇪', 'GRU', '#811b37', '#ffffff', '#d9b46c', white, cream),
    team('ROM', 'Roumanie', '🇷🇴', 'FRR', '#ffce32', '#003b83', '#ce1126', ink, ink),
    team('FIJ', 'Fidji', '🇫🇯', 'FRU', '#fffdf8', '#14171c', '#67c7e9', ink, ink),
    team('ESP', 'Espagne', '🇪🇸', 'ESP', '#b6132a', '#ffc400', '#182f62', white, cream),
    team('ARG', 'Argentine', '🇦🇷', 'UAR', '#82cef3', '#ffffff', '#12294c', ink, ink),
    team('CAN', 'Canada', '🇨🇦', 'RC', '#c8102e', '#ffffff', '#181818', white, cream),
    team('SCO', 'Écosse', '🏴󠁧󠁢󠁳󠁣󠁴󠁿', 'SRU', '#101e3d', '#ffffff', '#9673b9', white, cream),
    team('URU', 'Uruguay', '🇺🇾', 'URU', '#58bceb', '#122d55', '#ffc72c', ink, ink),
    team('IRE', 'Irlande', '🇮🇪', 'IRFU', '#006541', '#ffffff', '#ff883e', white, cream),
    team('POR', 'Portugal', '🇵🇹', 'FPR', '#ba142e', '#006747', '#ffffff', white, cream),
    team('FRA', 'France', '🇫🇷', 'FFR', '#1345ad', '#ffffff', '#ee3046', white, cream),
    team('USA', 'États-Unis', '🇺🇸', 'USAR', '#10284d', '#e11d3f', '#ffffff', white, cream),
    team('JAP', 'Japon', '🇯🇵', 'JRFU', '#c41932', '#ffffff', '#151d31', white, cream),
    team('SAM', 'Samoa', '🇼🇸', 'LSR', '#003fa3', '#ffffff', '#e52d44', white, cream),
    team('WAL', 'Pays de Galles', '🏴󠁧󠁢󠁷󠁬󠁳󠁿', 'WRU', '#c8102e', '#ffffff', '#006b45', white, cream),
    team('ZIM', 'Zimbabwe', '🇿🇼', 'ZRU', '#ffffff', '#006747', '#ffd343', ink, ink),
    team('ENG', 'Angleterre', '🏴󠁧󠁢󠁥󠁮󠁧󠁿', 'RFU', '#ffffff', '#b31330', '#142649', ink, ink),
    team('TON', 'Tonga', '🇹🇴', 'TRU', '#be1029', '#ffffff', '#831025', white, cream),
  ]
  const teams = Object.fromEntries(entries.map(t => [t.code, t]))
  const brand = team('XV', 'Le XV', '🏉', 'XV', '#ff6b45', cream, '#00b4a0', ink, ink)
  function resolve(code) {
    const t = teams[code]
    return t?.name && t.flag && t.initials && t.crest?.status &&
      Object.keys(brand.kit).every(key => /^#[0-9a-f]{6}$/i.test(t.kit?.[key])) ? t : brand
  }
  return { teams, resolve }
})()
