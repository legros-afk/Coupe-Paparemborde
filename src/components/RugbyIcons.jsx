export function RugbyBallIcon({ className = '' }) {
  return <svg data-rugby-ball="true" viewBox="0 0 64 44" className={className} aria-hidden="true" focusable="false">
    <ellipse cx="32" cy="22" rx="29" ry="18" fill="#faf5ec" stroke="#1a1208" strokeWidth="4" transform="rotate(-18 32 22)" />
    <path d="M12 27Q32 5 52 17M17 33Q35 15 53 23" fill="none" stroke="#c8d430" strokeWidth="3" strokeLinecap="round" />
  </svg>
}

export function RugbyPostsIcon({ className = '' }) {
  return <svg data-rugby-posts="true" viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
    <path d="M14 6V58M50 6V58M14 25H50" fill="none" stroke="#faf5ec" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M14 6V58M50 6V58M14 25H50" fill="none" stroke="#1a1208" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
}
