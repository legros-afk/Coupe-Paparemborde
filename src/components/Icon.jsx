const paths = {
  home: 'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',
  ball: 'M3 17C3 8 9 3 18 3q3 0 3 4c0 9-6 14-15 14q-3 0-3-4ZM8 16l8-8m-7 4 3 3m0-6 3 3',
  chat: 'M3 5h18v13H9l-6 4ZM7 10h10M7 14h6',
  profile: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 7 0 0 1 16 0Z',
  admin: 'M12 2 3 6v5q0 7 9 11 9-4 9-11V6ZM8 12l3 3 5-6',
  shuffle: 'M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3',
}

export default function Icon({ name, size = 22 }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  )
}
