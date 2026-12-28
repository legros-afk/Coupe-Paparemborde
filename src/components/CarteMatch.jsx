import { useState } from 'react'
import DuelIntro, { claimIntro } from './DuelIntro'
import StatutBadge from './StatutBadge'
import Flag from './Flag'
import DuelIcon from './DuelIcon'
import DuelScene from './DuelScene'
import Icon from './Icon'
import { canShowDuel } from '../utils/duelState'
import { nom } from '../data/countries'
import { PHASES } from '../constants'

function formatDate(ts) {
  if (!ts) return ''
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
  }).format(new Date(ts))
}

function Team({ code, owner }) {
  return (
    <span className="flex flex-col items-center gap-1 min-w-0 [overflow-wrap:anywhere]">
      <span className="h-16 flex items-center justify-center">
        <Flag code={code} width={68} className="max-h-16 object-contain" />
      </span>
      <strong className="text-sm leading-tight">{nom(code)}</strong>
      {owner && <span className="text-xs text-orange-dark font-semibold">{owner.prenom}</span>}
    </span>
  )
}

export default function CarteMatch({ match, homeUser, awayUser, onClick }) {
  const [intro, setIntro] = useState(null)

  function openChat() {
    const won = match.statut === 'TERMINE' && Number.isFinite(match.homeScore) &&
      Number.isFinite(match.awayScore) && match.homeScore !== match.awayScore
    if (canShowDuel(homeUser, awayUser) && claimIntro(match.id, won)) {
      setIntro({ match, home: homeUser, away: awayUser, won, onFinish: onClick })
    } else {
      onClick()
    }
  }

  const isDuel = homeUser != null || awayUser != null
  const showDuel = canShowDuel(homeUser, awayUser) && match.duel
  const phase = PHASES[match.phase] ?? PHASES.PHASE_DE_POULES
  const clickable = !!onClick && isDuel
  const scored = ['TERMINE', 'EN_COURS'].includes(match.statut)

  return (
    <>
      <article data-match-id={match.id} className={`panel w-full p-4 text-center transition duration-200 ${isDuel ? 'border-orange-rwc' : ''}`}>
        <span className="flex items-center justify-between gap-1 mb-3 text-xs font-semibold">
          <span className="flex gap-2 items-center text-left">
            <span aria-hidden="true" className={`w-2 h-4 skew-x-[-15deg] shrink-0 ${phase.color}`} />
            {phase.label}{match.groupe ? ` · Gr. ${match.groupe}` : ''}
          </span>
          <StatutBadge statut={match.statut} />
        </span>
        <span className="grid grid-cols-[1fr_auto_1fr] gap-2">
          <Team code={match.homeTeamCode} owner={homeUser} />
          <span className="flex flex-col items-center justify-center gap-2">
            <span className={`rounded-xl px-3 py-1 font-black tabular-nums bg-warm-black ${scored ? 'text-creme-light text-xl' : 'italic text-lime-rwc'}`}>
              {scored ? `${match.homeScore ?? '–'} : ${match.awayScore ?? '–'}` : 'VS'}
            </span>
            <span className="text-xs font-semibold max-w-24">{formatDate(match.dateTimestamp)}</span>
          </span>
          <Team code={match.awayTeamCode} owner={awayUser} />
        </span>
        {match.stade && <span className="block mt-3 text-xs">{match.stade}{match.ville ? `, ${match.ville}` : ''}</span>}
        {showDuel && <DuelScene match={match} home={homeUser} away={awayUser} compact />}
        {isDuel && (
          <div className="border-t border-dashed border-creme-mid mt-3 pt-3">
            <span className="flex items-center justify-center gap-1 text-xs font-bold text-orange-dark">
              <DuelIcon /> Duel familial
            </span>
            {clickable && (
              <button type="button" onClick={openChat}
                className="action mt-3 w-full bg-teal-light text-warm-black">
                <Icon name="chat" /> Ouvrir le chat du match
              </button>
            )}
          </div>
        )}
      </article>
      {intro && <DuelIntro {...intro} onDismiss={() => setIntro(null)} />}
    </>
  )
}
