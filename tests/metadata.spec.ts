/**
 * Plugin display-metadata declarations.
 *
 * The Host reads these without activating the plugin, and every miss falls
 * back SILENTLY — a card that loses its icon or its localized title reports
 * nothing. So the declarations, the files they point at, and the publication
 * list that has to carry those files are pinned together here.
 *
 * The ceilings and shapes mirror the author contract in the official
 * `docs/cookbook/adding-a-package.md` ("Add optional plugin display metadata");
 * this spec asserts the declarations, not a reimplementation of the Host's
 * reader.
 */

import { readFileSync, statSync } from 'node:fs'
import { satisfies } from 'semver'
import { describe, expect, it } from 'vitest'

const root = new URL('../', import.meta.url)
const read = (path: string): string => readFileSync(new URL(path, root), 'utf8')

/** The Host's icon ceiling, in bytes. */
const ICON_BYTE_LIMIT = 256 * 1024

const manifest = JSON.parse(read('package.json')) as {
  engines: { dsh: string }
  peerDependencies: Record<string, string>
  icon?: string
  exports?: Record<string, unknown>
  files?: readonly string[]
}

describe('desktop compatibility', () => {
  it('does not claim support for an unverified breaking line', () => {
    for (const v of ['0.5.0-alpha.1', '0.5.0', '1.0.0']) {
      expect(satisfies(v, manifest.engines.dsh, { includePrerelease: true })).toBe(false)
    }
  })
  it.each(['0.2.1-rc.2', '0.3.0-rc.1', '0.3.0-rc.2', '0.3.0-rc.4', '0.3.0-rc.5', '0.4.0-rc.1', '0.4.0-rc.2', '0.4.0', '0.4.1'])('accepts DSH %s on every kernel peer', version => {
    // dsh-app-boot checks all DSH peers with prereleases enabled (issue #27).
    const peers = Object.entries(manifest.peerDependencies).filter(([name]) => name.startsWith('@deepseek-ai/dsh-'))
    expect(satisfies(version, manifest.engines.dsh, { includePrerelease: true })).toBe(true)
    expect(peers.length).toBeGreaterThan(0)
    for (const [name, range] of peers) expect(satisfies(version, range, { includePrerelease: true }), name).toBe(true)
  })
})

describe('plugin display metadata', () => {
  it('declares an icon the published manifest also carries', () => {
    expect(manifest.icon).toBe('./icon.svg')
    expect(manifest.exports?.['./icon']).toBe(manifest.icon)
    expect(manifest.files).toContain('icon.svg')
  })

  it('exports the locale entry the Host looks up first', () => {
    expect(manifest.exports?.['./locale/*.json']).toBe('./locale/*.json')
    expect(manifest.files).toContain('locale/*.json')
  })

  it('keeps both dictionaries non-empty and JSON-parseable', () => {
    for (const language of ['en', 'zh']) {
      const meta = (JSON.parse(read(`locale/${language}.json`)) as { meta?: Record<string, unknown> }).meta
      expect(Object.keys(meta ?? {}).sort()).toEqual(['description', 'title'])
      for (const value of Object.values(meta ?? {})) {
        expect(typeof value).toBe('string')
        expect((value as string).trim()).not.toBe('')
      }
    }
  })

  it('keeps the icon self-contained and under the Host byte ceiling', () => {
    const source = read('icon.svg')
    expect(source).toMatch(/<svg[\s>]/)
    expect(statSync(new URL('icon.svg', root)).size).toBeLessThanOrEqual(ICON_BYTE_LIMIT)
    // Rendered as an image: it reaches nothing outside its own file.
    expect(source).not.toMatch(/(?:xlink:)?href\s*=\s*["'](?:https?:|\/\/|\.\.)/)
  })
})
