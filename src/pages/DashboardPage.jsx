import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCurrentUser } from '../hooks/useCurrentUser'
import { useUsers } from '../hooks/useUsers'
import { useMatches } from '../hooks/useMatches'
import CarteMatch from '../components/CarteMatch'
import PhotoProfil from '../components/PhotoProfil'
import Flag from '../components/Flag'
import { nom } from '../data/countries'
import { buildCodeToUser, computeStandings, userCountries } from '../utils/standings'
import LoadingSpinner from '../components/LoadingSpinner'

import Icon from '../components/Icon'

export default function DashboardPage() {
  const navigate    = useNavigate()
  const { user }    = useAuth()
  const profile     = useCurrentUser(user?.uid)
  const allUsers    = useUsers()
  const { matches: allMatches } = useMatches()

  const codeVersUser = buildCodeToUser(allUsers)
  const standings    = computeStandings(allUsers, allMatches)
  const me           = standings.find(u => u.uid === user?.uid)
  const mesPays      = userCountries(profile)

  const duels = allMatches.filter(
    m => codeVersUser[m.homeTeamCode] || codeVersUser[m.awayTeamCode]
  )

  const upcoming = allMatches
    .filter(m => m.statut !== 'TERMINE')
    .slice(0, 5)

  const top5 = standings.slice(0, 5)

  if (!profile) return <LoadingSpinner />

  return (
    <div className="pb-24">
      <header className="pitch pb-14">
        <p className="eyebrow">Australie · 2027</p>
        <h1 className="mt-3 text-[clamp(1.5rem,7.2vw,2.3rem)] font-black tracking-tighter leading-none">
          Coupe<br />Paparemborde
        </h1>
        <p className="mt-3 text-sm font-semibold text-teal-light">Le tournoi en famille</p>
        <img src="/art/duel-mascot.png" alt="" className="absolute right-2 top-1/2 -translate-y-1/2 w-[32%] rounded-full -rotate-6" />
      </header>

      <div className="relative px-4 -mt-7 flex flex-col gap-5">
        {/* User card */}
        <div className="panel p-4 flex items-center gap-3 break-words">
          <PhotoProfil url={profile.photoUrl} prenom={profile.prenom} avatar={profile.avatar} teamCode={mesPays[0]} size={56} />
          <div className="flex-1 min-w-0">
            <p className="font-bold text-warm-black">Bonjour, {profile.prenom} !</p>
            {mesPays.length > 0
              ? <p className="text-sm text-warm-gray mt-0.5 flex items-center gap-1 flex-wrap">
                  {mesPays.map(c => <Flag key={c} code={c} width={36} />)}
                  <span className="ml-1">{mesPays.length === 1 ? nom(mesPays[0]) : `${mesPays.length} pays`}</span>
                </p>
              : <p className="text-sm text-warm-black mt-0.5">Pays non encore attribués</p>
            }
          </div>
          <div className="flex flex-col items-center flex-shrink-0">
            <span className="text-3xl font-bold text-orange-dark">{me?.points ?? 0}</span>
            <span className="text-xs text-warm-gray">pts</span>
          </div>
        </div>

        <div className="flex gap-3">
          <button onClick={() => navigate('/matchs')} className="action flex-1">
            <Icon name="ball" /> Matchs
          </button>
          <button onClick={() => navigate('/chat/general')} className="action flex-1 bg-teal-light text-warm-black">
            <Icon name="chat" /> Chat
          </button>
        </div>

        {/* Duels */}
        {duels.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-3">
              <h2 className="text-xl tracking-tight font-extrabold text-warm-black">Duels familiaux</h2>
            </div>
            <div className="flex flex-col gap-3">
              {duels.slice(0, 3).map(m => (
                <CarteMatch key={m.id} match={m}
                  homeUser={codeVersUser[m.homeTeamCode]}
                  awayUser={codeVersUser[m.awayTeamCode]}
                  onClick={() => navigate(`/chat/${m.id}`)}
                />
              ))}
            </div>
          </section>
        )}

        {/* Upcoming */}
        {upcoming.length > 0 && (
          <section>
            <h2 className="text-xl tracking-tight font-extrabold text-warm-black mb-3">Prochains matchs</h2>
            <div className="flex flex-col gap-3">
              {upcoming.map(m => (
                <CarteMatch key={m.id} match={m}
                  homeUser={codeVersUser[m.homeTeamCode]}
                  awayUser={codeVersUser[m.awayTeamCode]}
                  onClick={codeVersUser[m.homeTeamCode] || codeVersUser[m.awayTeamCode]
                    ? () => navigate(`/chat/${m.id}`) : undefined}
                />
              ))}
            </div>
          </section>
        )}

        {/* Rankings */}
        {top5.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xl tracking-tight font-extrabold text-warm-black">Classement</h2>
              <button onClick={() => navigate('/classement')}
                className="text-sm font-semibold text-orange-dark">
                Voir tout →
              </button>
            </div>
            <div className="panel overflow-hidden">
              {top5.map((u, i) => (
                <div key={u.uid}
                  className={`flex items-center gap-3 px-4 py-3 ${i < top5.length - 1 ? 'border-b border-gray-50' : ''}`}>
                  <span className="rounded-full bg-creme w-7 h-7 text-center font-black leading-7 shrink-0">
                    {i + 1}
                  </span>
                  <PhotoProfil url={u.photoUrl} prenom={u.prenom} avatar={u.avatar} teamCode={u.countryCodes?.[0]} size={38} />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-warm-black truncate">{u.prenom} {u.nom}</p>
                    {userCountries(u).length > 0 && (
                      <p className="text-xs text-warm-gray flex items-center gap-1 flex-wrap">
                        {userCountries(u).map(c => <Flag key={c} code={c} width={24} />)}
                      </p>
                    )}
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-bold text-orange-dark">{u.points} <span className="text-xs font-normal text-warm-gray">pts</span></p>
                    <p className="text-xs text-warm-gray">{u.victoires}V · {u.matchsJoues}J</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
