import { resolveVenue } from '../data/venues'

const INK = '#1A1208'
const CREAM = '#FAF5EC'
const TEAL = '#00B4A0'
const ORANGE = '#E8401C'
const LIME = '#C8D430'

function Sky({ color = TEAL, night = false }) {
  return <>
    <rect width="400" height="180" fill={night ? INK : color} />
    {!night && <g fill={CREAM} stroke={INK} strokeWidth="2">
      <path d="M35 38Q45 25 58 37Q72 24 82 40Z" />
      <path d="M285 30Q296 17 309 30Q324 20 334 34Z" />
    </g>}
  </>
}

function Floodlight({ x, y = 38, flip = false }) {
  return <g transform={`translate(${x} ${y}) ${flip ? 'scale(-1 1)' : ''}`} stroke={INK} strokeWidth="3">
    <path d="M0 0L-5 92M-13 4H13M-10 4V-5H10V4Z" fill={CREAM} />
    <path d="M-7 0H7" stroke={LIME} strokeWidth="5" />
  </g>
}

function Pitch({ oval = false }) {
  return <g stroke={INK} strokeWidth="3">
    <path d={oval ? 'M45 142Q200 105 355 142Q200 190 45 142Z' : 'M35 132L365 132L390 180H10Z'} fill="#5F9147" />
    <path d={oval ? 'M75 143Q200 120 325 143Q200 171 75 143Z' : 'M62 145H338M200 137V180'} fill="none" stroke={CREAM} strokeWidth="2" />
  </g>
}

function Seats({ primary = ORANGE, secondary = CREAM, y = 104 }) {
  return <g stroke={INK} strokeWidth="3">
    <path d={`M25 ${y}Q200 ${y - 38} 375 ${y}L355 145H45Z`} fill={primary} />
    <path d={`M45 ${y + 12}Q200 ${y - 18} 355 ${y + 12}M55 ${y + 25}Q200 ${y} 345 ${y + 25}`} fill="none" stroke={secondary} strokeWidth="8" />
  </g>
}

function Adelaide() {
  return <>
    <Sky color="#F5EDD8" />
    <path d="M300 55A25 25 0 0 1 350 55Z" fill={ORANGE} stroke={INK} strokeWidth="3" />
    <path d="M0 82Q45 35 95 75Q150 20 220 72Q290 32 400 78V112H0Z" fill="#B99B68" stroke={INK} strokeWidth="3" />
    <g fill={CREAM} stroke={INK} strokeWidth="2">
      <path d="M195 62H215V94H195ZM220 50H242V94H220ZM248 67H268V94H248ZM275 56H297V94H275Z" />
    </g>
    <g fill="#5F9147" stroke={INK} strokeWidth="2"><circle cx="35" cy="103" r="18" /><circle cx="365" cy="103" r="20" /><circle cx="330" cy="108" r="14" /></g>
    <path d="M20 122Q62 55 168 83L160 105Q80 82 42 132ZM232 83Q338 55 380 122L358 132Q320 82 240 105Z" fill={CREAM} stroke={INK} strokeWidth="4" />
    <path d="M185 91H215V132H185Z" fill={ORANGE} stroke={INK} strokeWidth="3" />
    <path d="M190 98H210M190 107H210" stroke={CREAM} strokeWidth="4" />
    <Seats primary="#A84B3C" secondary="#5F9147" y={119} />
    <Pitch oval />
  </>
}

function Perth() {
  return <>
    <Sky color="#64B5C6" />
    <path d="M0 91Q100 72 200 91T400 91V120H0Z" fill="#3B8EA5" stroke={INK} strokeWidth="3" />
    <path d="M15 111Q200 12 385 111L355 151H45Z" fill="#B98545" stroke={INK} strokeWidth="4" />
    <path d="M12 103Q200 2 388 103L365 117Q200 35 35 117Z" fill={CREAM} stroke={INK} strokeWidth="4" />
    <g stroke={INK} strokeWidth="2"><path d="M60 76L45 108M110 46L95 101M160 27L153 91M240 27L247 91M290 46L305 101M340 76L355 108" /></g>
    <path d="M48 117Q200 53 352 117M58 130Q200 76 342 130" fill="none" stroke={ORANGE} strokeWidth="9" />
    <Floodlight x={48} y={35} /><Floodlight x={352} y={35} flip />
    <Pitch oval />
  </>
}

function StadiumAustralia() {
  return <>
    <Sky night />
    <path d="M15 112Q200 8 385 112" fill="none" stroke={CREAM} strokeWidth="12" />
    <g fill="none" stroke={CREAM} strokeWidth="3">
      <path d="M15 112Q200 8 385 112M40 91L75 105L105 72L140 97L175 57L210 91L245 55L280 94L315 70L350 102" />
      <path d="M50 42V139M350 42V139M38 45H62M338 45H362" strokeWidth="5" />
    </g>
    <Seats primary="#7A6E65" secondary={ORANGE} y={105} />
    <path d="M65 112Q200 82 335 112" fill="none" stroke={LIME} strokeWidth="5" />
    <Pitch />
  </>
}

function Townsville() {
  return <>
    <Sky color="#F2A65A" />
    <path d="M245 94Q300 30 360 94Z" fill="#B97855" stroke={INK} strokeWidth="3" />
    <path d="M25 91H375V139H25Z" fill="#7A6E65" stroke={INK} strokeWidth="4" />
    <path d="M15 84L385 84L360 99H40Z" fill={CREAM} stroke={INK} strokeWidth="4" />
    <path d="M45 108H355M55 122H345" stroke={ORANGE} strokeWidth="9" />
    <g fill={LIME} stroke={INK} strokeWidth="2"><circle cx="65" cy="82" r="6" /><circle cx="135" cy="82" r="6" /><circle cx="265" cy="82" r="6" /><circle cx="335" cy="82" r="6" /></g>
    <Floodlight x={45} y={45} /><Floodlight x={355} y={45} flip />
    <Pitch />
  </>
}

function Docklands() {
  return <>
    <rect width="400" height="180" fill="#46515A" />
    <path d="M0 20H400V54H0Z" fill={CREAM} stroke={INK} strokeWidth="4" />
    <path d="M200 20V54M0 37H400M65 20V54M135 20V54M265 20V54M335 20V54" stroke={INK} strokeWidth="3" />
    <path d="M15 54H385" stroke={LIME} strokeWidth="7" />
    <path d="M20 60L55 145H345L380 60Z" fill="#7A6E65" stroke={INK} strokeWidth="4" />
    <path d="M45 82H355M55 103H345M65 124H335" stroke={CREAM} strokeWidth="12" />
    <path d="M105 70L120 139M295 70L280 139" stroke={ORANGE} strokeWidth="18" />
    <Pitch oval />
  </>
}

function Brisbane() {
  return <>
    <Sky color="#77B9C8" />
    <g fill="none" stroke={INK} strokeWidth="3"><path d="M245 90V35M335 90V35M235 42H345M245 48L290 90L335 48M245 48L335 90" /><path d="M220 90H360" strokeWidth="6" /></g>
    <path d="M20 95L380 95L355 145H45Z" fill="#9E2A0E" stroke={INK} strokeWidth="4" />
    <g fill="none" stroke={CREAM} strokeWidth="6"><path d="M15 91L65 45L115 91L165 45L215 91M185 91L235 45L285 91L335 45L385 91" /><path d="M65 45V91M165 45V91M235 45V91M335 45V91" strokeWidth="3" /></g>
    <path d="M50 116H350M60 130H340" stroke={INK} strokeWidth="10" />
    <Pitch />
  </>
}

function SydneyFootball() {
  return <>
    <Sky color="#64B5C6" />
    <path d="M18 108Q65 42 125 62Q200 5 275 62Q335 42 382 108L350 148H50Z" fill="#E7EEF0" stroke={INK} strokeWidth="4" />
    <path d="M35 103Q85 58 135 75Q200 28 265 75Q315 58 365 103L345 115Q310 82 265 94Q200 50 135 94Q90 82 55 115Z" fill={CREAM} stroke={INK} strokeWidth="3" />
    <g stroke={INK} strokeWidth="2"><path d="M85 70L60 105M135 54L115 96M200 38V88M265 54L285 96M315 70L340 105" /></g>
    <path d="M50 119Q200 67 350 119M60 133Q200 88 340 133" fill="none" stroke="#2774AE" strokeWidth="11" />
    <Pitch />
  </>
}

function Newcastle() {
  return <>
    <Sky color="#A8B5B8" />
    <path d="M300 105Q340 78 400 95V125H300Z" fill="#5F9147" stroke={INK} strokeWidth="3" />
    <path d="M355 92V61H370V92M352 61H373L369 51H356Z" fill={CREAM} stroke={INK} strokeWidth="3" />
    <path d="M25 98L355 78L375 97L45 119Z" fill={INK} stroke={INK} strokeWidth="4" />
    <path d="M45 119L65 145M350 98L335 145" stroke={INK} strokeWidth="6" />
    <path d="M40 122H360L340 150H60Z" fill="#2774AE" stroke={INK} strokeWidth="3" />
    <path d="M60 132H340" stroke={ORANGE} strokeWidth="10" />
    <Floodlight x={70} y={50} /><Floodlight x={330} y={42} flip />
    <Pitch />
  </>
}

function Generic() {
  return <><Sky /><Seats /><Pitch oval /></>
}

const SCENES = {
  adelaide: Adelaide, perth: Perth, 'stadium-australia': StadiumAustralia,
  townsville: Townsville, docklands: Docklands, brisbane: Brisbane,
  'sydney-football': SydneyFootball, newcastle: Newcastle, generic: Generic,
}

export default function VenueBackdrop({ stade, ville, compact = false, className = '' }) {
  const venue = resolveVenue(stade, ville)
  const Scene = SCENES[venue.key] || Generic
  return <svg
    data-venue-backdrop={venue.key}
    data-venue-name={venue.name}
    viewBox="0 0 400 180"
    preserveAspectRatio="xMidYMid slice"
    className={`pointer-events-none absolute inset-0 h-full w-full ${compact ? 'opacity-40' : 'opacity-50'} ${className}`}
    aria-hidden="true"
    focusable="false"
  ><Scene /></svg>
}
