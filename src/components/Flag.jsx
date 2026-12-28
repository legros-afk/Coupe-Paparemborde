import { useState } from 'react'
import { PAR_CODE, nom } from '../data/countries'
import { isPlaceholderCode } from '../data/placeholders'
import { LOGO_CODES, logoUrl, logoBacking } from '../data/logos'

// Chaîne de repli : blason local → drapeau flagcdn → emoji.
// Les fonds reprennent la revue visuelle : marine pour GEO/SCO/URU, blanc sinon.
export default function Flag({ code, width = 24, className = '' }) {
  const [failure, setFailure] = useState({ code: null, stage: 0 })
  const stage = failure.code === code ? failure.stage : 0
  const pays = PAR_CODE[code]

  if (isPlaceholderCode(code)) {
    return (
      <span role="img" aria-label={nom(code)} title={nom(code)}
        className={`inline-flex items-center justify-center border-2 border-dashed border-warm-gray text-warm-gray font-black ${className}`}
        style={{ width, height: width, borderRadius: 8, fontSize: Math.round(width * 0.45) }}>
        ?
      </span>
    )
  }

  const sources = []
  if (pays && LOGO_CODES.has(code)) {
    sources.push({ src: logoUrl(code), rounded: false, crest: true })
  }
  if (pays) {
    const base   = width <= 20 ? 40 : width <= 40 ? 80 : 160
    const retina = Math.min(base * 2, 160)
    sources.push({
      src:    `https://flagcdn.com/w${base}/${pays.cc}.png`,
      srcSet: `https://flagcdn.com/w${retina}/${pays.cc}.png 2x`,
      rounded: true,
      crest: false,
    })
  }

  const current = sources[stage]

  if (!current) {
    return <span style={{ fontSize: Math.round(width * 0.8) }}>{pays?.drapeau ?? '🏉'}</span>
  }

  const padding = current.crest ? Math.max(2, Math.round(width / 16)) : 0

  return (
    <img
      src={current.src}
      srcSet={current.srcSet}
      width={width}
      alt={current.crest ? `Emblème ${pays.nom}` : pays.nom}
      loading="lazy"
      onError={() => setFailure({ code, stage: stage + 1 })}
      className={`inline-block ${current.rounded ? 'rounded-[3px] shadow-sm' : 'object-contain'} ${className}`}
      style={{
        height: current.crest ? width : 'auto',
        padding,
        backgroundColor: current.crest ? logoBacking(code) : undefined,
        borderRadius: current.crest ? 6 : undefined,
      }}
    />
  )
}
