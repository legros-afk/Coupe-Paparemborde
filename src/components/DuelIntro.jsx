import { useEffect, useRef } from 'react'
import { PHASES } from '../constants'
import DuelScene from './DuelScene'

// Only called by an intentional card click, never during render or route loading.
export function claimIntro(id, won) {
  if (!id) return false
  const key = `coupe-${won ? 'victory' : 'duel'}:${id}`
  try {
    if (sessionStorage.getItem(key)) return false
    sessionStorage.setItem(key, 'seen')
    return true
  } catch {
    return false // Without session storage, go straight to chat.
  }
}



export default function DuelIntro({ match, home, away, won, onFinish, onDismiss }) {
  const phase = PHASES[match.phase]
  const dialog = useRef(null)

  useEffect(() => {
    const node = dialog.current
    node.showModal()
    return () => node.close()
  }, [])

  function dismiss() {
    onDismiss()
  }

  function finish() {
    onFinish()
  }

  return (
    <dialog ref={dialog} aria-label="Duel familial"
      onCancel={event => { event.preventDefault(); dismiss() }}
      className="arena rounded-3xl backdrop:bg-warm-black/70">
      <p className="eyebrow py-5">Duel familial</p>
      <DuelScene match={match} home={home} away={away} />
      {won && <p className="inline-block mt-4 bg-warm-black rounded-xl py-2 px-4 font-bold">
        {phase?.label} · <span className="text-lime-rwc">+{phase?.points ?? 0} points</span>
      </p>}
      <div className="flex flex-wrap justify-center gap-2 px-4 py-5">
        <button type="button" onClick={dismiss}
          className="min-h-11 px-5 rounded-full font-bold border border-creme-light">
          Fermer
        </button>
        <button type="button" onClick={finish}
          className="min-h-11 px-5 rounded-full font-bold bg-orange-rwc text-white">
          Ouvrir le chat →
        </button>
      </div>
    </dialog>
  )
}
