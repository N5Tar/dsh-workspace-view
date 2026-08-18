import { mkdir, mkdtemp, symlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { describe, expect, it } from 'vitest'
import { listWorkspaceDirectory, resolveWorkspaceDirectory } from '../src/index.ts'

const config = { maxEntries: 100, maxScannedEntries: 1000, ignoredNames: ['node_modules'] }

describe('workspace listing', () => {
  it('sorts directories before files and marks hidden rows', async () => {
    const root = await mkdtemp(join(tmpdir(), 'dsh-workspace-view-'))
    await mkdir(join(root, 'z-dir'))
    await mkdir(join(root, 'a-dir'))
    await mkdir(join(root, 'node_modules'))
    await writeFile(join(root, 'b.ts'), '')
    await writeFile(join(root, '.env'), '')
    const result = await listWorkspaceDirectory(root, undefined, config)
    expect(result.entries.map(row => [row.name, row.kind, row.hidden])).toEqual([
      ['a-dir', 'directory', false],
      ['z-dir', 'directory', false],
      ['.env', 'file', true],
      ['b.ts', 'file', false],
    ])
  })

  it('rejects paths outside the workspace, including symlink escapes', async () => {
    const root = await mkdtemp(join(tmpdir(), 'dsh-workspace-root-'))
    const outside = await mkdtemp(join(tmpdir(), 'dsh-workspace-outside-'))
    await symlink(outside, join(root, 'escape'))
    await expect(resolveWorkspaceDirectory(root, outside)).rejects.toThrow('outside the workspace')
    await expect(resolveWorkspaceDirectory(root, join(root, 'escape'))).rejects.toThrow('outside the workspace')
  })

  it('reports truncation after filtering ignored names', async () => {
    const root = await mkdtemp(join(tmpdir(), 'dsh-workspace-limit-'))
    await writeFile(join(root, 'a'), '')
    await writeFile(join(root, 'b'), '')
    const result = await listWorkspaceDirectory(root, undefined, { maxEntries: 1, maxScannedEntries: 100, ignoredNames: [] })
    expect(result.entries).toHaveLength(1)
    expect(result.truncated).toBe(true)
  })
})
