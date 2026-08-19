import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { EventEmitter } from 'node:events'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { afterEach, describe, expect, it } from 'vitest'
import {
  createWorkspaceEntriesHandler, listWorkspaceDirectory, resolveWorkspaceDirectory,
} from '../src/index.ts'

const config = { maxEntries: 100, maxScannedEntries: 1000, maxConcurrentScans: 8, ignoredNames: ['node_modules'] }
const temporaryDirectories: string[] = []

async function temporaryDirectory(prefix: string): Promise<string> {
  const path = await mkdtemp(join(tmpdir(), prefix))
  temporaryDirectories.push(path)
  return path
}

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map(path => rm(path, { recursive: true, force: true })))
})

interface TestResponse {
  status: number
  headers: Record<string, string | number | readonly string[]>
  body: unknown
}

async function request(
  handler: (req: IncomingMessage, res: ServerResponse) => Promise<void>,
  method: string,
  url: string,
): Promise<TestResponse> {
  const headers: TestResponse['headers'] = {}
  let bodyText = ''
  const req = Object.assign(new EventEmitter(), { method, url }) as IncomingMessage
  const res = {
    statusCode: 0,
    setHeader(name: string, value: string | number | readonly string[]) { headers[name.toLowerCase()] = value },
    end(value?: string) { bodyText = value ?? '' },
  } as unknown as ServerResponse
  await handler(req, res)
  return {
    status: res.statusCode,
    headers,
    body: bodyText === '' ? undefined : JSON.parse(bodyText) as unknown,
  }
}

describe('workspace listing', () => {
  it('sorts directories before files and marks hidden rows', async () => {
    const root = await temporaryDirectory('dsh-workspace-view-')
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
    const root = await temporaryDirectory('dsh-workspace-root-')
    const outside = await temporaryDirectory('dsh-workspace-outside-')
    await symlink(outside, join(root, 'escape'))
    await expect(resolveWorkspaceDirectory(root, outside)).rejects.toThrow('outside the workspace')
    await expect(resolveWorkspaceDirectory(root, join(root, 'escape'))).rejects.toThrow('outside the workspace')
  })

  it('reports return-limit truncation after filtering ignored names', async () => {
    const root = await temporaryDirectory('dsh-workspace-limit-')
    await writeFile(join(root, 'a'), '')
    await writeFile(join(root, 'b'), '')
    const result = await listWorkspaceDirectory(root, undefined, { maxEntries: 1, maxScannedEntries: 100, maxConcurrentScans: 8, ignoredNames: [] })
    expect(result.entries).toHaveLength(1)
    expect(result.truncated).toBe(true)
  })

  it('does not report scan truncation when a directory exactly meets the scan limit', async () => {
    const root = await temporaryDirectory('dsh-workspace-exact-limit-')
    await writeFile(join(root, 'a'), '')
    await writeFile(join(root, 'b'), '')
    const result = await listWorkspaceDirectory(root, undefined, { maxEntries: 100, maxScannedEntries: 2, maxConcurrentScans: 8, ignoredNames: [] })
    expect(result.entries).toHaveLength(2)
    expect(result.truncated).toBe(false)
  })

  it('honors maxScannedEntries even when maxEntries is larger', async () => {
    const root = await temporaryDirectory('dsh-workspace-scan-limit-')
    await writeFile(join(root, 'a'), '')
    await writeFile(join(root, 'b'), '')
    await writeFile(join(root, 'c'), '')
    const result = await listWorkspaceDirectory(root, undefined, { maxEntries: 100, maxScannedEntries: 2, maxConcurrentScans: 8, ignoredNames: [] })
    expect(result.entries).toHaveLength(2)
    expect(result.truncated).toBe(true)
  })
})

describe('workspace entries route', () => {
  it('accepts GET only', async () => {
    const handler = createWorkspaceEntriesHandler(() => undefined, config)
    const result = await request(handler, 'POST', '/api/workspace-view/entries')
    expect(result).toMatchObject({
      status: 405,
      headers: { allow: 'GET' },
      body: { error: 'method not allowed' },
    })
  })

  it('requires a live Session workspace', async () => {
    const handler = createWorkspaceEntriesHandler(() => undefined, config)
    await expect(request(handler, 'GET', '/api/workspace-view/entries')).resolves.toMatchObject({
      status: 400,
      body: { error: 'session is required' },
    })
    await expect(request(handler, 'GET', '/api/workspace-view/entries?sessionId=missing')).resolves.toMatchObject({
      status: 404,
      body: { error: 'workspace unavailable' },
    })
  })

  it('uses the Host-owned Session root and ignores arbitrary root parameters', async () => {
    const root = await temporaryDirectory('dsh-workspace-route-root-')
    const outside = await temporaryDirectory('dsh-workspace-route-outside-')
    await writeFile(join(root, 'inside.txt'), '')
    await writeFile(join(outside, 'outside.txt'), '')
    const handler = createWorkspaceEntriesHandler(id => id === 'known' ? root : undefined, config)
    const query = new URLSearchParams({ sessionId: 'known', root: outside })
    const result = await request(handler, 'GET', `/api/workspace-view/entries?${query.toString()}`)
    expect(result.status).toBe(200)
    expect(result.body).toMatchObject({ root: await realpath(root), entries: [{ name: 'inside.txt' }] })
  })

  it('rejects scans above the configured concurrency ceiling', async () => {
    const root = await temporaryDirectory('dsh-workspace-route-busy-')
    const handler = createWorkspaceEntriesHandler(() => root, { ...config, maxConcurrentScans: 0 })
    const result = await request(handler, 'GET', '/api/workspace-view/entries?sessionId=known')
    expect(result).toMatchObject({
      status: 429,
      headers: { 'retry-after': '1' },
      body: { error: 'workspace scanner is busy' },
    })
  })

  it('rejects Session-bound path escapes without exposing native errors', async () => {
    const root = await temporaryDirectory('dsh-workspace-route-boundary-')
    const outside = await temporaryDirectory('dsh-workspace-route-target-')
    const handler = createWorkspaceEntriesHandler(() => root, config)
    const escapeQuery = new URLSearchParams({ sessionId: 'known', path: outside })
    await expect(request(handler, 'GET', `/api/workspace-view/entries?${escapeQuery.toString()}`)).resolves.toMatchObject({
      status: 403,
      body: { error: 'path is outside the workspace' },
    })
    const missingQuery = new URLSearchParams({ sessionId: 'known', path: join(root, 'missing') })
    const missing = await request(handler, 'GET', `/api/workspace-view/entries?${missingQuery.toString()}`)
    expect(missing).toMatchObject({ status: 400, body: { error: 'directory unavailable' } })
    expect(JSON.stringify(missing.body)).not.toContain(root)
    expect(JSON.stringify(missing.body)).not.toContain('ENOENT')
  })
})
