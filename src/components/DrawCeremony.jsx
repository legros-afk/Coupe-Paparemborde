import { useEffect, useRef, useState } from 'react'
import { PAYS, nom } from '../data/countries'
import { createDraw } from '../utils/draw'
import Flag from './Flag'
import Icon from './Icon'

function Countries({ codes }) {
  return (
    <ul className="grid grid-cols-2 gap-2 mt-2">
      {codes.map(code => (
        <li key={code} className="flex flex-col items-center justify-center gap-1 bg-creme rounded-xl p-2 text-xs font-semibold">
          <Flag code={code} width={52} className="max-h-12 object-contain" />
          {nom(code)}
        </li>
      ))}
    </ul>
  )
}

export default function DrawCeremony({ users, onCancel, onConfirm }) {
  const dialog = useRef(null)
  const list = useRef(null)
  const pending = useRef(false)
  const [codes, setCodes] = useState(() => PAYS.map(p => p.code))
  const [draw, setDraw] = useState(null)
  const [count, setCount] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const members = new Map(users.map(u => [u.uid, u]))
  const each = users.length ? Math.floor(codes.length / users.length) : 0
  const extra = codes.length - each * users.length
  const changed = draw && (draw.assignments.length !== users.length ||
    draw.assignments.some(a => !members.has(a.uid)))
  const reviewing = draw && count > draw.assignments.length

  useEffect(() => {
    const node = dialog.current
    node.showModal()
    return () => node.close()
  }, [])

  useEffect(() => {
    if (!draw || reviewing) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const timer = setTimeout(() => setCount(motion.matches ? draw.assignments.length + 1 : count + 1),
      motion.matches ? 0 : 1500)
    return () => clearTimeout(timer)
  }, [draw, count, reviewing])

  function start() {
    try {
      setError('')
      setDraw(createDraw(codes, users.map(u => u.uid)))
      setCount(1)
    } catch {
      setError('Tirage impossible. Vérifiez les membres et les pays sélectionnés.')
    }
  }

  async function confirm() {
    if (!reviewing || changed || pending.current) return
    pending.current = true
    setSaving(true)
    setError('')
    try {
      await onConfirm(draw)
    } catch {
      pending.current = false
      setSaving(false)
      setError('Enregistrement impossible. Vérifiez votre connexion et réessayez ce tirage.')
    }
  }

  return (
    <dialog ref={dialog} aria-labelledby="draw-title"
      onCancel={event => { event.preventDefault(); if (!pending.current) onCancel() }}
      className="panel w-[94%] max-w-lg text-warm-black backdrop:bg-warm-black/70">
      <div className="flex flex-col max-h-[88dvh] overflow-y-auto">
        <header className="pitch !pt-5 pb-5 shrink-0">
          <p className="eyebrow">{!draw ? 'Sélection' : reviewing ? 'Récapitulatif' : `Membre ${count} sur ${draw.assignments.length}`}</p>
          <h2 id="draw-title" className="text-2xl font-black">Tirage au sort</h2>
        </header>
        {reviewing && (
          <button type="button" className="shrink-0 py-2 text-sm font-bold text-orange-dark bg-creme"
            onClick={() => {
              list.current.focus({ preventScroll: true })
              list.current.scrollTop = list.current.scrollHeight
            }}>
            ↓ Voir la fin des attributions
          </button>
        )}
        <div ref={list} key={count} className="min-h-0 overflow-y-auto overscroll-contain p-4 pb-8 [scrollbar-gutter:stable]"
          tabIndex={0} aria-label={reviewing ? 'Attributions par membre' : 'Pays du tirage'} role="region">
          {!draw ? (
            <>
              <p className="mb-3 text-sm">Décochez les pays à exclure. Le tirage restera privé jusqu’à votre confirmation.</p>
              <div className="grid grid-cols-2 gap-2">
                {PAYS.map(({ code, nom }) => {
                  const selected = codes.includes(code)
                  return (
                    <button key={code} aria-pressed={selected}
                      onClick={() => setCodes(list => selected ? list.filter(c => c !== code) : [...list, code])}
                      className={`flex items-center gap-1 px-2 min-h-14 rounded-xl text-xs font-bold border transition-colors duration-200 ${
                        selected ? 'border-teal-rwc bg-teal-rwc/10' : 'border-creme-mid'}`}>
                      <Flag code={code} width={32} />
                      <span className="flex-1 [overflow-wrap:anywhere]">{nom}</span>
                      {selected && <span aria-hidden="true">✓</span>}
                    </button>
                  )
                })}
              </div>
            </>
          ) : (
            <>
              {(reviewing ? draw.assignments : draw.assignments.slice(count - 1, count)).map(({ uid, countryCodes }) => (
                <section key={uid} className="draw-entry mb-4 text-center">
                  <h3 className="text-lg font-black break-words">{members.get(uid)?.prenom} {members.get(uid)?.nom}</h3>
                  <Countries codes={countryCodes} />
                </section>
              ))}
              {reviewing && draw.leftovers.length > 0 && (
                <section className="text-center border-t border-creme-mid pt-3">
                  <h3 className="font-bold">Sans propriétaire</h3>
                  <Countries codes={draw.leftovers} />
                </section>
              )}
            </>
          )}
        </div>
        <footer className="shrink-0 max-h-[42dvh] overflow-y-auto p-4 border-t border-creme-mid text-center text-sm">
          <p role="status" className="mb-2">
            {!draw ? `${codes.length} pays pour ${users.length} membres : ${each} chacun, ${extra} sans propriétaire.`
              : reviewing ? 'La confirmation remplacera toutes les attributions actuelles, y compris celles des pays exclus.'
              : `${members.get(draw.assignments[count - 1].uid)?.prenom} : ${draw.assignments[count - 1].countryCodes.map(nom).join(', ')}`}
          </p>
          {(changed || error) && <p role="alert" className="mb-2 text-orange-dark font-semibold">
            {changed ? 'La liste des membres a changé. Annulez et relancez le tirage.' : error}
          </p>}
          {!draw ? (
            <button key="start" className="action w-full" onClick={start} disabled={!each}>
              <Icon name="shuffle" /> {each ? 'Lancer le tirage' : 'Sélection insuffisante'}
            </button>
          ) : reviewing ? (
            <button key="confirm" className="action w-full bg-orange-dark" disabled={saving || changed} onClick={confirm}>
              {saving ? 'Enregistrement…' : 'Confirmer et remplacer les attributions'}
            </button>
          ) : (
            <button key="skip" className="action w-full" onClick={() => setCount(draw.assignments.length + 1)}>Révéler tous les membres</button>
          )}
          <button className="w-full min-h-11 font-semibold mt-1" disabled={saving} onClick={onCancel}>Annuler</button>
        </footer>
      </div>
    </dialog>
  )
}
