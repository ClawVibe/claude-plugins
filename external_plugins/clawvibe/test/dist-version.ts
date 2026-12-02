/**
 * Guard: the committed dist/ must be built from the current manifest version.
 *
 * shared/version.ts inlines .claude-plugin/plugin.json at BUNDLE time, so bumping the
 * manifest without `bun run build` ships a daemon whose /health still reports the old
 * version. That is exactly what 0.1.11 did (it served "0.1.10"), and every
 * `agents up` / `agents restart` / `doctor` then warned of a stale daemon that a
 * restart could never fix. Run before tagging a release:
 *
 *   bun run test:dist
 */

import { readFileSync } from 'fs'
import { join } from 'path'

const ROOT = join(import.meta.dir, '..')
const manifest = JSON.parse(readFileSync(join(ROOT, '.claude-plugin', 'plugin.json'), 'utf8'))
const bundle = readFileSync(join(ROOT, 'dist', 'gateway-daemon.js'), 'utf8')

// The inlined manifest object follows bun's `// .claude-plugin/plugin.json` banner.
const m = bundle.match(/\/\/ \.claude-plugin\/plugin\.json\s*\nvar \w+ = \{[^}]*?\bversion: "([^"]+)"/)
const built = m?.[1]

if (built === manifest.version) {
  console.log(`PASS  dist/gateway-daemon.js reports ${built}, matching plugin.json`)
  process.exit(0)
}
console.log(
  `FAIL  dist/gateway-daemon.js reports ${built ?? '(no inlined manifest found)'}, ` +
    `plugin.json is ${manifest.version} — run \`bun run build\` and commit dist/`,
)
process.exit(1)
