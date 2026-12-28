import { HAIR_COLORS, HAIR_CUTS, SKIN_TONES, parseAvatar } from '../utils/avatar'
import '../data/rugbyTeams'

const INK = '#1a1208'
const CREAM = '#faf5ec'

function Arm({ path, hand, skin, open = false }) {
  return <>
    <path d={path} fill="none" stroke={INK} strokeWidth="15" />
    <path d={path} fill="none" stroke={skin} strokeWidth="9" />
    <circle cx={hand[0]} cy={hand[1]} r="8" fill={skin} />
    {open && <path d={`M${hand[0] - 5} ${hand[1] - 5}L${hand[0] + 7} ${hand[1] - 9}M${hand[0] - 6} ${hand[1]}L${hand[0] + 9} ${hand[1] - 2}M${hand[0] - 4} ${hand[1] + 5}L${hand[0] + 7} ${hand[1] + 5}`} fill="none" strokeWidth="2.5" />}
  </>
}

function Ball({ x, y, skin, hand }) {
  return <>
    <g transform={`rotate(-25 ${x} ${y})`}>
      <ellipse data-avatar-ball="true" cx={x} cy={y} rx="24" ry="15" fill={CREAM} />
      <path d={`M${x - 6} ${y}Q${x + 4} ${y - 6} ${x + 14} ${y}M${x + 2} ${y - 5}L${x + 2} ${y + 6}M${x + 9} ${y - 4}L${x + 11} ${y + 4}`} fill="none" strokeWidth="2" />
    </g>
    <circle cx={hand[0]} cy={hand[1]} r="8" fill={skin} />
    <path d={`M${hand[0] - 5} ${hand[1] - 4}Q${hand[0]} ${hand[1] - 8} ${hand[0] + 5} ${hand[1] - 4}`} fill="none" strokeWidth="2.5" />
  </>
}

export default function FamilyAvatar({ avatar, teamCode = 'XV', faceOnly = false, className = '', pose = 'carry', flip = false }) {
  const value = parseAvatar(avatar)
  if (!value) return null

  const team = globalThis.RugbyTeams.resolve(teamCode)
  const kit = team.kit
  const skin = SKIN_TONES[value.skin]
  const hair = HAIR_COLORS[value.hair]
  const carrying = ['carry', 'win', 'try'].includes(pose)
  const celebrating = ['win', 'try'].includes(pose)
  const passing = pose === 'pass'
  const kicking = pose === 'kick'
  const leftPath = celebrating ? 'M67 145Q38 115 30 78' : passing ? 'M67 145Q90 170 135 165' : kicking ? 'M67 145Q40 130 25 105' : 'M67 145Q43 180 48 220'
  const leftHand = celebrating ? [30, 78] : passing ? [135, 165] : kicking ? [25, 105] : [48, 222]
  const rightPath = celebrating ? 'M130 145Q160 115 174 88' : passing ? 'M130 145Q155 160 180 150' : kicking ? 'M130 145Q160 130 180 105' : 'M130 145Q151 175 160 211'
  const rightHand = celebrating ? [174, 88] : passing ? [180, 150] : kicking ? [180, 105] : [160, 211]

  return (
    <svg
      data-family-avatar="true"
      data-face-only={faceOnly ? 'true' : 'false'}
      data-pose={pose}
      data-hair-cut={value.cut}
      data-flipped={flip ? 'true' : 'false'}
      viewBox={faceOnly ? '25 0 150 150' : celebrating || kicking ? '-10 0 220 300' : '0 0 200 300'}
      className={className}
      aria-hidden="true"
      focusable="false"
      role="presentation"
    >
      <g transform={flip ? 'translate(200 0) scale(-1 1)' : undefined} stroke={INK} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        {(carrying || kicking) && <path d="M25 156L50 156M20 174L46 174M27 192L50 192" fill="none" stroke={kit.accent} strokeWidth="4" />}

        {/* Legs and boots */}
        <g transform={celebrating ? 'rotate(12 75 224)' : kicking ? 'rotate(8 75 224)' : undefined}>
          {kicking && <path d="M75 224L72 270L91 270L96 224Z" fill="none" stroke={CREAM} strokeWidth="9" />}
          <path d="M75 224L72 270L91 270L96 224Z" fill={skin} />
          <path d="M71 254L91 254L91 278L63 278Q60 270 71 254Z" fill={kit.secondary} />
          <path d="M74 254L72 270M84 254L84 274" fill="none" stroke={kit.primary} />
          <path d="M63 278Q60 270 71 254L91 254L91 278Z" fill={INK} />
        </g>
        {kicking ? <g data-kicking-leg="true">
          <path d="M110 226L150 240L182 204" fill="none" stroke={CREAM} strokeWidth="30" />
          <path d="M110 226L150 240L182 204" fill="none" stroke={INK} strokeWidth="24" />
          <path d="M110 226L150 240L182 204" fill="none" stroke={skin} strokeWidth="16" />
          <path d="M150 240L182 204" fill="none" stroke={INK} strokeWidth="20" />
          <path d="M150 240L182 204" fill="none" stroke={kit.secondary} strokeWidth="13" />
          <path d="M176 196L190 190Q199 190 202 199L194 211L180 214Z" fill={INK} stroke={CREAM} strokeWidth="4" />
          <path d="M184 200L194 197" fill="none" stroke={kit.primary} strokeWidth="3" />
        </g> : <g transform={celebrating ? 'rotate(-12 110 224)' : undefined}>
          <path d="M104 224L109 270L128 270L125 224Z" fill={skin} />
          <path d="M109 254L129 254L140 278L109 278Z" fill={kit.secondary} />
          <path d="M116 254L120 274M125 254L130 270" fill="none" stroke={kit.primary} />
          <path d="M109 278L109 254L129 254Q140 270 140 278Z" fill={INK} />
        </g>}

        <Arm path={leftPath} hand={leftHand} skin={skin} open={passing || kicking} />

        {/* Shirt and shorts */}
        <path d="M72 128Q100 116 128 128L139 194Q100 207 61 194Z" fill={kit.primary} />
        <path d="M72 128L88 122L100 137L112 122L128 128" fill="none" stroke={kit.secondary} />
        <path d="M61 190Q100 200 139 190L135 233L103 233L100 215L97 233L65 233Z" fill={kit.secondary} />
        <text transform={flip ? 'translate(200 0) scale(-1 1)' : undefined} x="100" y="172" textAnchor="middle" fill={kit.text} stroke={kit.outline} strokeWidth="1.5"
          fontSize="22" fontWeight="900" fontFamily="Inter, system-ui, sans-serif">{team.initials}</text>

        {carrying ? <>
          <path d={rightPath} fill="none" stroke={INK} strokeWidth="15" />
          <path d={rightPath} fill="none" stroke={skin} strokeWidth="9" />
          <Ball x={celebrating ? 182 : 172} y={celebrating ? 80 : 214} skin={skin} hand={celebrating ? [174, 88] : [158, 214]} />
        </> : <Arm path={rightPath} hand={rightHand} skin={skin} open={passing || kicking} />}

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
        {celebrating
          ? <path d="M82 101Q100 128 119 99Q100 112 82 101Z" fill={CREAM} />
          : <path d="M82 101Q100 116 119 99" fill="none" strokeWidth="3" />}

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
