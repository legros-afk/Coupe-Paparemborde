import { useEffect, useRef } from 'react'
import PhotoProfil from './PhotoProfil'
import Flag from './Flag'
import { nom } from '../data/countries'

// Only called by an intentional card click, never during render or route loading.
export function claimIntro(id) {
  if (!id) return false
  const key = `coupe-duel:${id}`
  try {
    if (sessionStorage.getItem(key)) return false
    sessionStorage.setItem(key, 'seen')
    return true
  } catch {
    return false // Without session storage, go straight to chat.
  }
}

function Player({ user, code, away }) {
  return (
    <div className={`fighter ${away ? 'challenger' : ''}`}>
      <PhotoProfil prenom={user.prenom} url={user.photoUrl} size={76} />
      <strong className="text-xl italic font-black truncate w-full">{user.prenom}</strong>
      <div className="h-14 grid place-items-center">
        <Flag code={code} width={70} className="max-h-14 object-contain" />
      </div>
      <span className="text-xs font-bold uppercase">{nom(code)}</span>
    </div>
  )
}

export default function DuelIntro({ match, home, away, onFinish }) {
  const dialog = useRef(null)
  const finish = useRef(onFinish)
  useEffect(() => { finish.current = onFinish }, [onFinish])

  useEffect(() => {
    const node = dialog.current
    node.showModal()
    const timer = setTimeout(() => node.close(), 2200)
    node.onclose = () => finish.current()
    return () => {
      clearTimeout(timer)
      node.onclose = null
    }
  }, [])

  return (
    <dialog ref={dialog} aria-label="Duel familial" className="arena rounded-3xl backdrop:bg-warm-black/70">
      <p className="eyebrow py-5">Duel familial</p>
      <div className="relative grid grid-cols-2 gap-14 px-2 items-center">
        <Player user={home} code={match.homeTeamCode} />
        <b className="impact">VS</b>
        <Player user={away} code={match.awayTeamCode} away />
      </div>
      <form method="dialog" className="py-5">
        <button className="min-h-11 px-5 rounded-full font-bold border border-creme-light">Passer au chat →</button>
      </form>
    </dialog>
  )
}
