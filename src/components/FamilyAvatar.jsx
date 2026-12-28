import { HAIR_COLORS, HAIR_CUTS, SKIN_TONES, parseAvatar } from '../utils/avatar'
import '../data/rugbyTeams'

const INK = '#1a1208'
const CREAM = '#faf5ec'

export default function FamilyAvatar({ avatar, teamCode = 'XV', faceOnly = false, className = '' }) {
  const value = parseAvatar(avatar)
  if (!value) return null

  const team = globalThis.RugbyTeams.resolve(teamCode)
  const kit = team.kit
  const skin = SKIN_TONES[value.skin]
  const hair = HAIR_COLORS[value.hair]

  return (
    <svg
      data-family-avatar="true"
      data-face-only={faceOnly ? 'true' : 'false'}
      viewBox={faceOnly ? '25 0 150 150' : '0 0 200 300'}
      className={className}
      aria-hidden="true"
      focusable="false"
      role="presentation"
    >
      <g stroke={INK} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        {/* Legs and boots */}
        <path d="M75 224L72 270L91 270L96 224Z" fill={skin} />
        <path d="M104 224L109 270L128 270L125 224Z" fill={skin} />
        <path d="M71 254L91 254L91 278L63 278Q60 270 71 254Z" fill={kit.secondary} />
        <path d="M109 254L129 254L140 278L109 278Z" fill={kit.secondary} />
        <path d="M74 254L72 270M84 254L84 274M116 254L120 274M125 254L130 270" fill="none" stroke={kit.primary} />
        <path d="M63 278Q60 270 71 254L91 254L91 278Z" fill={INK} />
        <path d="M109 278L109 254L129 254Q140 270 140 278Z" fill={INK} />

        {/* Left arm */}
        <path d="M67 145Q43 180 48 220" fill="none" stroke={INK} strokeWidth="15" />
        <path d="M67 145Q43 180 48 220" fill="none" stroke={skin} strokeWidth="9" />
        <circle cx="48" cy="222" r="8" fill={skin} />

        {/* Shirt and shorts */}
        <path d="M72 128Q100 116 128 128L139 194Q100 207 61 194Z" fill={kit.primary} />
        <path d="M72 128L88 122L100 137L112 122L128 128" fill="none" stroke={kit.secondary} />
        <path d="M61 190Q100 200 139 190L135 233L103 233L100 215L97 233L65 233Z" fill={kit.secondary} />
        <text x="100" y="172" textAnchor="middle" fill={kit.text} stroke={kit.outline} strokeWidth="1.5"
          fontSize="22" fontWeight="900" fontFamily="Inter, system-ui, sans-serif">{team.initials}</text>

        {/* Right arm and ball */}
        <path d="M130 145Q151 175 160 211" fill="none" stroke={INK} strokeWidth="15" />
        <path d="M130 145Q151 175 160 211" fill="none" stroke={skin} strokeWidth="9" />
        <g transform="rotate(-25 172 214)">
          <ellipse cx="172" cy="214" rx="24" ry="15" fill={CREAM} />
          <path d="M166 214Q176 208 186 214M174 209L174 220M181 210L183 218" fill="none" strokeWidth="2" />
        </g>
        <circle cx="158" cy="214" r="8" fill={skin} />
        <path d="M153 210Q158 206 163 210" fill="none" strokeWidth="2.5" />

        {/* Neck, ears and head */}
        <path d="M82 108L80 137Q100 149 120 137L118 108Z" fill={skin} />
        <circle cx="51" cy="78" r="10" fill={skin} />
        <circle cx="149" cy="78" r="10" fill={skin} />
        <path d="M100 28Q145 28 145 76Q145 116 100 122Q55 116 55 76Q55 28 100 28Z" fill={skin} />

        {value.cut !== 'bare' && <path d={HAIR_CUTS[value.cut]} fill={hair} />}

        {/* Face */}
        <path d="M75 73Q80 68 85 73M115 73Q120 68 125 73" fill="none" strokeWidth="2.5" />
        <circle cx="81" cy="79" r="3.5" fill={INK} stroke="none" />
        <circle cx="119" cy="79" r="3.5" fill={INK} stroke="none" />
        <path d="M100 79L96 93L104 93" fill="none" strokeWidth="2.5" />
        <path d="M82 101Q100 116 119 99" fill="none" strokeWidth="3" />

        {value.detail === 'specs' && (
          <g fill="none" strokeWidth="3">
            <rect x="66" y="68" width="28" height="22" rx="8" fill={CREAM} fillOpacity="0.35" />
            <rect x="106" y="68" width="28" height="22" rx="8" fill={CREAM} fillOpacity="0.35" />
            <path d="M94 76H106M66 74L55 70M134 74L145 70" />
          </g>
        )}
        {value.detail === 'tape' && <path d="M61 62Q99 48 139 62L136 72Q99 60 64 72Z" fill={kit.accent} />}
      </g>
    </svg>
  )
}
