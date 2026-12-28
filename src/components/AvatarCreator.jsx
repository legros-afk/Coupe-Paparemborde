import { useState } from 'react'
import FamilyAvatar from './FamilyAvatar'
import {
  AVATAR_GROUPS, DEFAULT_AVATAR, HAIR_COLORS, SKIN_TONES,
  parseAvatar, randomAvatar,
} from '../utils/avatar'

function Choice({ label, selected, onClick, disabled, swatch }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={`min-h-11 px-3 py-2 rounded-xl border-2 text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-50 ${
        selected
          ? 'border-orange-rwc bg-orange-rwc text-white'
          : 'border-gray-200 bg-white text-warm-black'
      }`}
    >
      {swatch && <span aria-hidden="true" className="w-4 h-4 rounded-full border border-warm-black/30 ring-1 ring-white/30" style={{ backgroundColor: swatch }} />}
      <span>{label}</span>
      {selected && <span aria-hidden="true">✓</span>}
    </button>
  )
}

export default function AvatarCreator({ value, onChange, teamCode = 'XV', defaultOpen = false, disabled = false }) {
  const [open, setOpen] = useState(defaultOpen)
  const avatar = parseAvatar(value) ?? DEFAULT_AVATAR
  const update = (key, next) => onChange({ ...avatar, [key]: next })

  return (
    <div className="rounded-2xl border border-gray-200 bg-creme-light p-3" data-avatar-creator="true">
      <div className="flex items-center gap-3">
        <div className="w-24 h-32 flex-shrink-0 rounded-xl bg-creme-mid border border-gray-200 overflow-hidden flex items-center justify-center">
          <FamilyAvatar avatar={avatar} teamCode={teamCode} className="w-full h-full" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-black text-warm-black">Mon joueur BD</p>
          <p className="text-xs text-warm-gray mt-1">Prêt à entrer en jeu.</p>
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen(current => !current)}
            className="mt-2 min-h-11 px-3 rounded-xl border border-gray-200 bg-white text-xs font-bold text-warm-black"
          >
            {open ? 'Réduire les options' : 'Personnaliser'}
          </button>
        </div>
      </div>

      {open && (
        <div className="mt-4 flex flex-col gap-4">
          <fieldset disabled={disabled}>
            <legend className="text-xs font-bold text-warm-gray uppercase tracking-wider mb-2">{AVATAR_GROUPS.skin.label}</legend>
            <div className="flex flex-wrap gap-2">
              {AVATAR_GROUPS.skin.values.map((skin, index) => (
                <button
                  key={skin}
                  type="button"
                  aria-label={`Peau : ${AVATAR_GROUPS.skin.labels[index]}`}
                  aria-pressed={avatar.skin === skin}
                  title={AVATAR_GROUPS.skin.labels[index]}
                  onClick={() => update('skin', skin)}
                  className={`relative w-11 h-11 rounded-full border-2 ${avatar.skin === skin ? 'border-orange-rwc ring-2 ring-orange-rwc/30' : 'border-gray-200 ring-1 ring-white/40'}`}
                  style={{ backgroundColor: SKIN_TONES[skin] }}
                >
                  {avatar.skin === skin && (
                    <span aria-hidden="true" className="absolute -right-1 -top-1 w-5 h-5 rounded-full bg-warm-black text-white text-xs flex items-center justify-center">✓</span>
                  )}
                </button>
              ))}
            </div>
          </fieldset>

          {['cut', 'hair', 'detail'].map(group => (
            <fieldset key={group} disabled={disabled}>
              <legend className="text-xs font-bold text-warm-gray uppercase tracking-wider mb-2">{AVATAR_GROUPS[group].label}</legend>
              <div className="grid grid-cols-2 gap-2">
                {AVATAR_GROUPS[group].values.map((option, index) => (
                  <Choice
                    key={option}
                    label={AVATAR_GROUPS[group].labels[index]}
                    selected={avatar[group] === option}
                    disabled={disabled}
                    swatch={group === 'hair' ? HAIR_COLORS[option] : null}
                    onClick={() => update(group, option)}
                  />
                ))}
              </div>
            </fieldset>
          ))}

          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange(randomAvatar())}
            className="min-h-11 rounded-xl border-2 border-teal-rwc text-teal-rwc bg-white text-sm font-bold disabled:opacity-50"
          >
            Au hasard
          </button>
        </div>
      )}
    </div>
  )
}
