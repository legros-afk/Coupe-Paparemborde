import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMatches } from '../hooks/useMatches'
import { useUsers } from '../hooks/useUsers'
import CarteMatch from '../components/CarteMatch'
import LoadingSpinner from '../components/LoadingSpinner'
import { PHASES } from '../constants'
import { buildCodeToUser } from '../utils/standings'

const PHASE_FILTERS = [
  { key: null, label: 'Tous' },
  ...Object.entries(PHASES).map(([key, v]) => ({ key, label: v.label })),
]

const STATUT_FILTERS = [
  { key: null,        label: 'Tous'      },
  { key: 'EN_COURS',  label: 'En direct' },
  { key: 'PLANIFIE',  label: 'À venir'   },
  { key: 'TERMINE',   label: 'Terminés'  },
]

function Chip({ active, label, onClick }) {
  return (
    <button aria-pressed={active} onClick={onClick}
      className={`flex-shrink-0 px-3 py-2.5 rounded-full text-xs font-semibold transition-colors ${
        active
          ? 'bg-warm-black text-lime-rwc'
          : 'bg-creme border border-creme-mid text-warm-black'
      }`}>
      {label}
    </button>
  )
}

export default function MatchesPage() {
  const navigate     = useNavigate()
  const { matches: allMatches, liveStatus, liveError } = useMatches()
  const allUsers     = useUsers()
  const [filtrePhase,  setFiltrePhase]  = useState(null)
  const [filtreStatut, setFiltreStatut] = useState(null)

  const codeVersUser = buildCodeToUser(allUsers)
  const liveLabel = {
    live: '● Direct automatique connecté',
    connecting: 'Connexion au direct…',
    reconnecting: 'Reconnexion au direct…',
    idle: 'Direct indisponible',
    pending: 'En attente d’approbation',
  }[liveStatus]

  const filtered = allMatches
    .filter(m => !filtrePhase  || m.phase  === filtrePhase)
    .filter(m => !filtreStatut || m.statut === filtreStatut)

  // Group by phase
  const groupes = {}
  filtered.forEach(m => {
    if (!groupes[m.phase]) groupes[m.phase] = []
    groupes[m.phase].push(m)
  })

  const phaseOrder = Object.keys(PHASES)
  const groupesTries = phaseOrder
    .filter(p => groupes[p])
    .map(p => ({ phase: p, matches: groupes[p] }))

  return (
    <div className="pb-24">
      <header className="pitch">
        <p className="eyebrow">Australie · 2027</p>
        <h1 className="text-3xl font-black tracking-tight mt-1">Calendrier</h1>
        {liveLabel && <p role="status" className="text-xs font-semibold mt-2" title={liveError ?? undefined}>{liveLabel}</p>}
      </header>

      {/* Filters */}
      <div className="panel relative mx-3 -mt-5 px-3 py-3 flex flex-col gap-2">
        <div role="group" aria-label="Phase" className="flex gap-2 overflow-x-auto scrollbar-hide p-1">
          {PHASE_FILTERS.map(f => (
            <Chip key={String(f.key)} label={f.label}
              active={filtrePhase === f.key}
              onClick={() => setFiltrePhase(f.key)} />
          ))}
        </div>
        <div role="group" aria-label="Statut" className="flex gap-2 overflow-x-auto scrollbar-hide p-1">
          {STATUT_FILTERS.map(f => (
            <Chip key={String(f.key)} label={f.label}
              active={filtreStatut === f.key}
              onClick={() => setFiltreStatut(f.key)} />
          ))}
        </div>
      </div>

      {/* Matches */}
      <div className="px-4 py-4 flex flex-col gap-6">
        {allMatches.length === 0
          ? <LoadingSpinner />
          : groupesTries.length === 0
            ? <p className="text-center text-warm-gray py-8">Aucun match pour ces filtres.</p>
            : groupesTries.map(({ phase, matches }) => {
                const meta = PHASES[phase] ?? PHASES.PHASE_DE_POULES
                return (
                  <section key={phase}>
                    <h2 className="text-xl font-extrabold tracking-tight text-warm-black mb-3">
                      {meta.label}
                      <span className="ml-2 text-warm-gray font-normal">({matches.length})</span>
                    </h2>
                    <div className="flex flex-col gap-3">
                      {matches.map(m => {
                        const isDuel = codeVersUser[m.homeTeamCode] || codeVersUser[m.awayTeamCode]
                        return (
                          <CarteMatch key={m.id} match={m}
                            homeUser={codeVersUser[m.homeTeamCode]}
                            awayUser={codeVersUser[m.awayTeamCode]}
                            onClick={isDuel ? () => navigate(`/chat/${m.id}`) : undefined}
                          />
                        )
                      })}
                    </div>
                  </section>
                )
              })
        }
      </div>
    </div>
  )
}
