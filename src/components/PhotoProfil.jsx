import FamilyAvatar from './FamilyAvatar'
import { parseAvatar } from '../utils/avatar'

export default function PhotoProfil({ url, prenom, avatar, teamCode = 'XV', size = 48 }) {
  const initiale = prenom?.charAt(0)?.toUpperCase() ?? '?'
  const parsedAvatar = parseAvatar(avatar)
  const style = { width: size, height: size, fontSize: size * 0.4 }

  return (
    <div
      style={style}
      role={parsedAvatar ? 'img' : undefined}
      aria-label={parsedAvatar ? `Avatar de ${prenom ?? 'membre'}` : undefined}
      className="rounded-full ring-2 ring-teal-rwc overflow-hidden flex-shrink-0 flex items-center justify-center bg-orange-rwc text-white font-bold"
    >
      {parsedAvatar
        ? <FamilyAvatar avatar={parsedAvatar} teamCode={teamCode} faceOnly className="w-full h-full" />
        : url
          ? <img src={url} alt={prenom} className="w-full h-full object-cover" />
          : <span>{initiale}</span>
      }
    </div>
  )
}
