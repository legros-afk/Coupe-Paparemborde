import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('./ci-deploy-guard.mjs', import.meta.url))

test('Cloudflare Workers Builds is blocked before deployment', () => {
  const result = spawnSync(process.execPath, [script], {
    env: { ...process.env, WORKERS_CI: '1' },
    encoding: 'utf8',
  })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /Production deploys run only through GitHub Actions/)
})

test('GitHub Actions and local deploys pass the environment guard', () => {
  const env = { ...process.env }
  delete env.WORKERS_CI
  const result = spawnSync(process.execPath, [script], { env, encoding: 'utf8' })
  assert.equal(result.status, 0)
  assert.match(result.stdout, /Deploy environment check passed/)
})
