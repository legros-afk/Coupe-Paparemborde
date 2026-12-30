if (process.env.WORKERS_CI === '1') {
  console.error('Deploy blocked: Cloudflare Workers Builds is disabled. Production deploys run only through GitHub Actions.')
  process.exit(1)
}

console.log('Deploy environment check passed.')
