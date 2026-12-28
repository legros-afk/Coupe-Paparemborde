import FamilyAvatar from './FamilyAvatar'
import Flag from './Flag'
import { RugbyBallIcon, RugbyPostsIcon } from './RugbyIcons'
import { nom } from '../data/countries'
import { parseAvatar } from '../utils/avatar'
import VenueBackdrop from './VenueBackdrop'
import { resolveVenue } from '../data/venues'
import { duelPose, duelText } from '../utils/duelState'

const KICKS = new Set(['conversion', 'penalty', 'threePoints', 'drop'])

function Player({ user, code, side, state, compact }) {
  const avatar = parseAvatar(user.avatar)
  const pose = duelPose(state, side)
  const initial = user.prenom?.charAt(0)?.toUpperCase() ?? '?'
  return <span className="flex min-w-0 flex-col items-center gap-1 text-center">
    <span
      key={`${side}-${state.revision}-${pose}`}
      data-duel-player={side}
      data-pose={pose}
      className={`${compact ? 'w-20 h-28' : 'w-28 h-40'} flex items-end justify-center ${state.animate ? 'duel-spring' : ''}`}
    >
      {avatar
        ? <FamilyAvatar avatar={avatar} teamCode={code} pose={pose} flip={side === 'away' && pose === 'kick'} className="w-full h-full" />
        : <span className={`${compact ? 'w-14 h-14' : 'w-20 h-20'} mb-2 rounded-full ring-2 ring-teal-rwc overflow-hidden flex items-center justify-center bg-orange-rwc text-white font-bold`}>
            {user.photoUrl ? <img src={user.photoUrl} alt="" className="w-full h-full object-cover" /> : initial}
          </span>}
    </span>
    <strong className={`${compact ? 'text-xs' : 'text-base'} max-w-full leading-tight [overflow-wrap:anywhere]`}>{user.prenom}</strong>
    <Flag code={code} width={compact ? 34 : 46} className="max-h-10 object-contain" />
    <span className={`${compact ? 'text-[10px]' : 'text-xs'} max-w-full font-semibold leading-tight [overflow-wrap:anywhere]`}>{nom(code)}</span>
  </span>
}

function Centre({ state, compact }) {
  const kick = state.event && KICKS.has(state.event.type) && !state.final
  const pass = duelPose(state, 'home') === 'pass' && duelPose(state, 'away') === 'pass'
  if (kick) return <span className={`${compact ? 'w-16 h-20' : 'w-24 h-28'} relative block`} data-duel-centre="kick">
    <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full" aria-hidden="true">
      <path d={state.event.side === 'home' ? 'M4 88Q42 72 70 20' : 'M96 88Q58 72 30 20'} fill="none" stroke="#faf5ec" strokeWidth="3" strokeDasharray="6 5" />
    </svg>
    <RugbyPostsIcon className="absolute right-0 top-0 w-1/2 h-1/2 rounded-lg bg-teal-rwc p-1" />
    <RugbyBallIcon className={`absolute w-1/2 left-0 top-1/2 rounded-lg bg-teal-rwc p-1 ${state.animate ? 'duel-kick-ball' : ''}`} />
  </span>
  if (pass) return <span className={`${compact ? 'w-12' : 'w-16'} block`} data-duel-centre="pass"><RugbyBallIcon className="w-full rounded-lg bg-teal-rwc p-1" /></span>
  return <span className={`${compact ? 'text-lg' : 'text-2xl'} font-black italic text-lime-rwc`} data-duel-centre="versus">VS</span>
}

export default function DuelScene({ match, home, away, compact = false }) {
  const state = match.duel
  if (!state) return null
  const text = duelText(state, { homeName: home.prenom, awayName: away.prenom })
  const venue = resolveVenue(match.stade, match.ville)
  const Wrapper = compact ? 'span' : 'div'
  const kick = state.event && KICKS.has(state.event.type)
  const scored = state.homeScore != null && state.awayScore != null
  return <Wrapper
    className={`${compact ? 'block mt-3 p-2' : 'block p-3'} relative overflow-hidden rounded-2xl border border-creme-light/40 bg-warm-black/85 text-creme-light`}
    data-duel-scene={compact ? 'compact' : 'full'}
    data-venue={venue.key}
    data-venue-name={venue.name}
    data-revision={state.revision}
    data-animate={state.animate ? 'true' : 'false'}
  >
    <VenueBackdrop stade={match.stade} ville={match.ville} compact={compact} />
    <span className="absolute inset-0 bg-warm-black/10" aria-hidden="true" />
    <span className="relative z-10 flex items-center justify-center gap-3 mb-1">
      <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">{text.announcement}</span>
      <span className="rounded-lg bg-creme-light text-warm-black px-3 py-1 font-black tabular-nums">
        {scored ? `${state.homeScore} – ${state.awayScore}` : 'VS'}
      </span>
    </span>
    <span className="relative z-10 grid grid-cols-[1fr_auto_1fr] gap-1 items-end">
      <Player user={home} code={match.homeTeamCode} side="home" state={state} compact={compact} />
      <Centre state={state} compact={compact} />
      <Player user={away} code={match.awayTeamCode} side="away" state={state} compact={compact} />
    </span>
    <span className="relative z-10 block mt-2 text-center">
      {text.eyebrow && <span className={state.event ? 'duel-bubble' : 'inline-block text-xs font-bold text-lime-rwc'}>
        {state.event && <span aria-hidden="true">{kick ? '🏉' : '🏈'} </span>}{text.eyebrow}
      </span>}
      <strong className={`${compact ? 'text-sm' : 'text-xl'} block mt-1 leading-tight [overflow-wrap:anywhere]`}>{text.title}</strong>
    </span>
  </Wrapper>
}
