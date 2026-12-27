import { useState } from 'react'
import { PAR_CODE, nom } from '../data/countries'
import { isPlaceholderCode } from '../data/placeholders'
import { LOGO_CODES, logoUrl } from '../data/logos'

// Emblème d'un pays. Chaîne de repli : logo local (si fourni dans public/logos
// et listé dans data/logos.js) → drapeau flagcdn (les emoji drapeaux ne
// s'affichent pas sous Windows) → emoji en dernier recours.
export default function Flag({ code, width = 24, className = '' }) {
  const [stage, setStage] = useState(0)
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
    sources.push({ src: logoUrl(code), rounded: false })
  }
  if (pays) {
    const base   = width <= 20 ? 40 : width <= 40 ? 80 : 160
    const retina = Math.min(base * 2, 160)
    sources.push({
      src:    `https://flagcdn.com/w${base}/${pays.cc}.png`,
      srcSet: `https://flagcdn.com/w${retina}/${pays.cc}.png 2x`,
      rounded: true,
    })
  }

  const current = sources[stage]

  if (!current) {
    return <span style={{ fontSize: Math.round(width * 0.8) }}>{pays?.drapeau ?? '🏉'}</span>
  }

  return (
    <img
      src={current.src}
      srcSet={current.srcSet}
      width={width}
      alt={pays.nom}
      loading="lazy"
      onError={() => setStage(s => s + 1)}
      className={`inline-block ${current.rounded ? 'rounded-[3px] shadow-sm' : 'object-contain'} ${className}`}
      style={{ height: 'auto' }}
    />
  )
}
