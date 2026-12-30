const requiredFirebaseValues = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
]

const problems = []
const [nodeMajor, nodeMinor] = process.versions.node.split('.').map(Number)
if (nodeMajor < 22 || (nodeMajor === 22 && nodeMinor < 19)) {
  problems.push('Node.js 22.19 or newer is required')
}

const missing = requiredFirebaseValues.filter((name) => !process.env[name]?.trim())
if (missing.length > 0) {
  problems.push(`missing: ${missing.join(', ')}`)
}

if (process.env.VITE_FIREBASE_PROJECT_ID && process.env.VITE_FIREBASE_PROJECT_ID !== 'gy2026') {
  problems.push('VITE_FIREBASE_PROJECT_ID must be gy2026')
}

if (process.env.VITE_LIVE_RELAY_URL !== '/') {
  problems.push('VITE_LIVE_RELAY_URL must be /')
}

const forbidden = [
  'SPORTSAPI_KEY',
  'SESSION_SECRET',
  'VITE_SPORTSAPI_KEY',
  'VITE_SESSION_SECRET',
].filter((name) => Boolean(process.env[name]))
if (forbidden.length > 0) {
  problems.push(`Worker secrets must not be exposed to the client build: ${forbidden.join(', ')}`)
}

if (problems.length > 0) {
  console.error(`Production environment validation failed: ${problems.join('; ')}`)
  process.exit(1)
}

console.log('Production environment validated: Firebase config, project gy2026 and live relay /.')
