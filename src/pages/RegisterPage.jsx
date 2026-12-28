import { useState } from 'react'
import { createUserWithEmailAndPassword } from 'firebase/auth'
import { doc, setDoc } from 'firebase/firestore'
import { Link, useNavigate } from 'react-router-dom'
import { auth, db } from '../firebase'
import { COLLECTION_USERS } from '../constants'
import { signInWithGoogleRegister } from '../utils/googleAuth'
import AvatarCreator from '../components/AvatarCreator'
import { DEFAULT_AVATAR } from '../utils/avatar'
import { buildRegistrationProfile } from '../utils/registration'

function translateError(code) {
  switch (code) {
    case 'auth/email-already-in-use': return 'Cette adresse e-mail est déjà utilisée.'
    case 'auth/invalid-email':        return 'Adresse e-mail invalide.'
    case 'auth/weak-password':        return 'Mot de passe trop court (minimum 6 caractères).'
    case 'auth/popup-blocked':        return 'Popup bloquée par le navigateur. Autorisez les popups et réessayez.'
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request': return null
    case 'permission-denied':         return 'Code famille invalide.'
    default:                          return 'Erreur lors de la création du compte.'
  }
}

export default function RegisterPage() {
  const navigate = useNavigate()
  const [prenom, setPrenom] = useState('')
  const [nom,    setNom]    = useState('')
  const [email,  setEmail]  = useState('')
  const [mdp,    setMdp]    = useState('')
  const [codeFamille, setCodeFamille] = useState('')
  const [showMdp, setShowMdp] = useState(false)
  const [error,   setError]   = useState(null)
  const [loading, setLoading] = useState(false)

  const [loadingGoogle, setLoadingGoogle] = useState(false)
  const [avatar, setAvatar] = useState({ ...DEFAULT_AVATAR })
  const [avatarSkipped, setAvatarSkipped] = useState(false)
  const canSubmit = prenom && nom && email && mdp.length >= 6 && codeFamille.trim() && !loading

  async function handleGoogle() {
    if (!codeFamille.trim()) {
      setError('Entrez d’abord le code famille.')
      return
    }
    setError(null)
    setLoadingGoogle(true)
    try {
      await signInWithGoogleRegister(auth, codeFamille.trim(), avatarSkipped ? null : avatar)
      navigate('/dashboard')
    } catch (err) {
      const msg = translateError(err.code)
      if (msg) setError(msg)
    } finally {
      setLoadingGoogle(false)
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!canSubmit) return
    setError(null)
    setLoading(true)
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, mdp)
      try {
        const savedAvatar = avatarSkipped ? null : avatar
        await setDoc(doc(db, COLLECTION_USERS, cred.user.uid), buildRegistrationProfile({
          uid: cred.user.uid,
          prenom,
          nom,
          email,
          avatar: savedAvatar,
          inviteCode: codeFamille.trim(),
        }))
      } catch (err) {
        // Profil refusé (mauvais code) : on supprime le compte Auth orphelin
        // pour que l'e-mail reste réutilisable au prochain essai.
        await cred.user.delete().catch(() => {})
        throw err
      }
      navigate('/dashboard')
    } catch (err) {
      setError(translateError(err.code))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-creme-light flex flex-col">
      {/* Top bar */}
      <div className="bg-white border-b border-gray-100 px-4 py-4 flex items-center gap-3">
        <Link to="/login" aria-label="Retour à la connexion" className="grid h-11 w-11 place-items-center text-2xl leading-none">←</Link>
        <h1 className="text-lg font-bold text-warm-black">Créer un compte</h1>
      </div>

      <div className="flex-1 px-4 py-6">
        <div className="bg-white rounded-3xl shadow-sm p-6 max-w-sm w-full mx-auto">
          {error && (
            <div role="alert" className="mb-4 px-4 py-3 rounded-xl bg-red-50 text-red-700 text-sm">
              {error}
            </div>
          )}

          {/* Code famille : seule porte d’entrée pour les nouvelles inscriptions */}
          <div className="mb-4">
            <label htmlFor="family-code" className="block text-sm font-medium text-warm-gray mb-1">Code famille (obligatoire)</label>
            <input id="family-code" type="text" value={codeFamille} onChange={e => setCodeFamille(e.target.value)}
              aria-label="Code famille" aria-describedby="family-code-help"
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-rwc/50 focus:border-orange-rwc"
              placeholder="Code reçu dans le groupe familial" required />
            <p id="family-code-help" className="mt-2 text-xs text-warm-gray">
              Ce code confirme que tu rejoins le bon groupe familial. Ton accès s’ouvre automatiquement dès qu’il est accepté.
            </p>
          </div>

          {/* Avatar BD facultatif, commun aux inscriptions e-mail et Google */}
          <div className="mb-4 flex flex-col gap-2">
            {!avatarSkipped ? (
              <AvatarCreator value={avatar} onChange={setAvatar} disabled={loading || loadingGoogle} />
            ) : (
              <div className="rounded-2xl border border-gray-200 bg-creme-light p-4 text-sm text-warm-gray">
                Avatar BD ignoré. Ta photo Google ou tes initiales seront utilisées.
              </div>
            )}
            <button type="button" onClick={() => setAvatarSkipped(current => !current)}
              disabled={loading || loadingGoogle}
              className="min-h-11 rounded-xl border border-gray-200 bg-white text-xs font-bold text-warm-gray disabled:opacity-50">
              {avatarSkipped ? 'Afficher mon avatar BD' : 'Passer pour l’instant'}
            </button>
            <p className="text-xs text-warm-gray text-center">Facultatif : tu pourras le modifier dans Mon profil.</p>
          </div>

          {/* Google button */}
          <button onClick={handleGoogle} type="button" disabled={loadingGoogle || loading || !codeFamille.trim()}
            className="w-full flex items-center justify-center gap-3 border border-gray-200 rounded-xl py-3 text-sm font-semibold text-warm-black hover:bg-gray-50 active:scale-95 transition-transform disabled:opacity-50 mb-4">
            {loadingGoogle
              ? <span className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
              : <GoogleIcon />
            }
            Continuer avec Google
          </button>

          <div className="flex items-center gap-3 mb-2">
            <div className="flex-1 h-px bg-gray-100" />
            <span className="text-xs text-warm-gray">ou créer avec e-mail</span>
            <div className="flex-1 h-px bg-gray-100" />
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex gap-3">
              <div className="flex-1">
                <label className="block text-sm font-medium text-warm-gray mb-1">Prénom</label>
                <input type="text" value={prenom} onChange={e => setPrenom(e.target.value)}
                  aria-label="Prénom"
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-rwc/50 focus:border-orange-rwc"
                  placeholder="Jean" required />
              </div>
              <div className="flex-1">
                <label className="block text-sm font-medium text-warm-gray mb-1">Nom</label>
                <input type="text" value={nom} onChange={e => setNom(e.target.value)}
                  aria-label="Nom"
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-rwc/50 focus:border-orange-rwc"
                  placeholder="Dupont" required />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-warm-gray mb-1">Adresse e-mail</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                aria-label="Adresse e-mail"
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-rwc/50 focus:border-orange-rwc"
                placeholder="votre@email.com" required />
            </div>

            <div>
              <label className="block text-sm font-medium text-warm-gray mb-1">
                Mot de passe <span className="text-xs text-warm-gray">(6 caractères min.)</span>
              </label>
              <div className="relative">
                <input type={showMdp ? 'text' : 'password'} value={mdp} onChange={e => setMdp(e.target.value)}
                  aria-label="Mot de passe"
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm pr-14 focus:outline-none focus:ring-2 focus:ring-orange-rwc/50 focus:border-orange-rwc"
                  placeholder="••••••••" required minLength={6} />
                <button type="button" onClick={() => setShowMdp(v => !v)}
                  aria-label={showMdp ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  className="absolute right-1 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center text-warm-gray text-lg">
                  {showMdp ? '🙈' : '👁️'}
                </button>
              </div>
            </div>

            <button type="submit" disabled={!canSubmit}
              className="mt-2 w-full bg-orange-rwc text-white font-semibold py-3 rounded-xl disabled:opacity-50 transition-opacity active:scale-95">
              {loading ? '…' : 'Créer mon compte'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18">
      <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"/>
      <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"/>
      <path fill="#FBBC05" d="M3.964 10.707A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.707V4.961H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.039l3.007-2.332z"/>
      <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.961L3.964 7.293C4.672 5.163 6.656 3.58 9 3.58z"/>
    </svg>
  )
}
