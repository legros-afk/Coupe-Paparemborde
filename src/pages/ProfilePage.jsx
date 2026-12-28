import { useEffect, useState } from 'react'
import { signOut } from 'firebase/auth'
import { deleteField, doc, updateDoc } from 'firebase/firestore'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCurrentUser } from '../hooks/useCurrentUser'
import { useUsers } from '../hooks/useUsers'
import { useMatches } from '../hooks/useMatches'
import PhotoProfil from '../components/PhotoProfil'
import AvatarCreator from '../components/AvatarCreator'
import Flag from '../components/Flag'
import { nom } from '../data/countries'
import { PHASES, COLLECTION_USERS } from '../constants'
import { auth, db } from '../firebase'
import { computeStandings, userCountries } from '../utils/standings'
import { DEFAULT_AVATAR, parseAvatar } from '../utils/avatar'

export default function ProfilePage() {
  const navigate    = useNavigate()
  const { user }    = useAuth()
  const profile     = useCurrentUser(user?.uid)
  const allUsers    = useUsers()
  const { matches } = useMatches()
  const [confirm, setConfirm] = useState(false)
  const storedAvatar = parseAvatar(profile?.avatar)
  const storedAvatarKey = storedAvatar ? JSON.stringify(storedAvatar) : ''
  const [avatarDraft, setAvatarDraft] = useState({ ...DEFAULT_AVATAR })
  const [avatarSaving, setAvatarSaving] = useState(false)
  const [avatarMessage, setAvatarMessage] = useState('')
  const [avatarError, setAvatarError] = useState('')

  useEffect(() => {
    setAvatarDraft(storedAvatar ? { ...storedAvatar } : { ...DEFAULT_AVATAR })
  }, [profile?.uid, storedAvatarKey])

  async function saveAvatar() {
    const parsed = parseAvatar(avatarDraft)
    if (!parsed || avatarSaving) return
    setAvatarSaving(true)
    setAvatarError('')
    setAvatarMessage('')
    try {
      await updateDoc(doc(db, COLLECTION_USERS, profile.uid), { avatar: parsed })
      setAvatarMessage('Avatar enregistré.')
    } catch {
      setAvatarError('Impossible d’enregistrer l’avatar. Réessaie.')
    } finally {
      setAvatarSaving(false)
    }
  }

  async function resetAvatar() {
    if (avatarSaving) return
    setAvatarSaving(true)
    setAvatarError('')
    setAvatarMessage('')
    try {
      await updateDoc(doc(db, COLLECTION_USERS, profile.uid), { avatar: deleteField() })
      setAvatarMessage('Avatar BD retiré. Ta photo ou tes initiales sont de nouveau affichées.')
    } catch {
      setAvatarError('Impossible de retirer l’avatar. Réessaie.')
    } finally {
      setAvatarSaving(false)
    }
  }

  async function handleLogout() {
    await signOut(auth)
    navigate('/login')
  }

  if (!profile) return null

  const me      = computeStandings(allUsers, matches).find(u => u.uid === profile.uid)
  const mesPays = userCountries(profile)

  return (
    <div className="pb-24">
      {/* Header */}
      <div className="bg-orange-rwc px-5 pt-12 pb-5 flex items-center justify-between">
        <h1 className="text-xl font-bold text-white">Mon profil</h1>
        <button onClick={() => setConfirm(true)}
          className="bg-white/20 text-white px-3 py-1.5 rounded-full text-sm font-medium">
          Déconnexion
        </button>
      </div>

      <div className="px-4 py-4 flex flex-col gap-4">
        {/* Identity */}
        <div className="bg-orange-rwc/10 rounded-2xl p-5 flex flex-col items-center gap-3">
          <PhotoProfil url={profile.photoUrl} prenom={profile.prenom} avatar={profile.avatar} teamCode={mesPays[0]} size={88} />
          <div className="text-center">
            <p className="text-xl font-bold text-warm-black">{profile.prenom} {profile.nom}</p>
            <p className="text-sm text-warm-gray mt-0.5">{profile.email}</p>
          </div>
        </div>

        {/* BD avatar */}
        <section className="bg-white rounded-2xl p-4 shadow-sm" aria-label="Avatar BD">
          <AvatarCreator value={avatarDraft} onChange={setAvatarDraft} teamCode={mesPays[0]} disabled={avatarSaving} />
          <div className="flex gap-2 mt-3">
            <button type="button" onClick={saveAvatar} disabled={avatarSaving || !parseAvatar(avatarDraft)}
              className="flex-1 min-h-11 bg-orange-rwc text-white rounded-xl text-sm font-bold disabled:opacity-50">
              {avatarSaving ? '…' : storedAvatar ? 'Enregistrer les modifications' : 'Créer mon avatar'}
            </button>
            {profile.avatar !== undefined && (
              <button type="button" onClick={resetAvatar} disabled={avatarSaving}
                className="min-h-11 px-3 border border-gray-200 rounded-xl text-xs font-bold text-warm-gray disabled:opacity-50">
                Retirer
              </button>
            )}
          </div>
          {avatarMessage && <p role="status" className="text-sm text-teal-rwc font-semibold mt-3">{avatarMessage}</p>}
          {avatarError && <p role="alert" className="text-sm text-red-700 mt-3">{avatarError}</p>}
        </section>

        {/* Countries */}
        {mesPays.length > 0 ? (
          <div className="bg-white rounded-2xl p-5 shadow-sm">
            <p className="text-xs font-semibold text-warm-gray uppercase tracking-wider text-center mb-4">
              {mesPays.length === 1 ? 'Mon pays' : `Mes pays (${mesPays.length})`}
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              {mesPays.map(code => (
                <div key={code} className="flex flex-col items-center gap-1.5 w-20">
                  <Flag code={code} width={48} />
                  <p className="text-xs font-semibold text-warm-black text-center leading-tight">{nom(code)}</p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-5 flex flex-col items-center gap-2 shadow-sm text-center">
            <span className="text-4xl">🏉</span>
            <p className="font-semibold text-warm-black">Pays non encore attribués</p>
            <p className="text-sm text-warm-gray">L'administrateur fera le tirage au sort bientôt.</p>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { emoji: '🏆', label: 'Points',   value: me?.points ?? 0,      bg: 'bg-orange-rwc/10', color: 'text-orange-rwc' },
            { emoji: '✅', label: 'Victoires', value: me?.victoires ?? 0,   bg: 'bg-teal-rwc/10',   color: 'text-teal-rwc'   },
            { emoji: '🏉', label: 'Matchs',    value: me?.matchsJoues ?? 0, bg: 'bg-lime-rwc/20',   color: 'text-warm-black' },
          ].map(({ emoji, label, value, bg, color }) => (
            <div key={label} className={`${bg} rounded-2xl p-3 flex flex-col items-center gap-1`}>
              <span className="text-xl">{emoji}</span>
              <p className={`text-2xl font-bold ${color}`}>{value}</p>
              <p className="text-xs text-warm-gray">{label}</p>
            </div>
          ))}
        </div>

        {/* Points system */}
        <div className="bg-white rounded-2xl p-5 shadow-sm">
          <p className="text-sm font-bold text-warm-black mb-3">Système de points</p>
          <div className="flex flex-col gap-2">
            {Object.entries(PHASES).map(([key, meta]) => (
              <div key={key} className="flex items-center justify-between">
                <span className="text-sm text-warm-gray">{meta.emoji} {meta.label}</span>
                <span className={`text-sm font-semibold px-2 py-0.5 rounded-full ${meta.color}`}>
                  {meta.points} pts
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Confirm dialog */}
      {confirm && (
        <div className="fixed inset-0 bg-black/50 flex items-end justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-sm">
            <h3 className="text-lg font-bold text-warm-black mb-2">Se déconnecter ?</h3>
            <p className="text-sm text-warm-gray mb-6">Vous devrez vous reconnecter pour accéder à l'application.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirm(false)}
                className="flex-1 py-3 border border-gray-200 rounded-xl text-sm font-semibold text-warm-gray">
                Annuler
              </button>
              <button onClick={handleLogout}
                className="flex-1 py-3 bg-red-500 rounded-xl text-sm font-semibold text-white">
                Déconnecter
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
