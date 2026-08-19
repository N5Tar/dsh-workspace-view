// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@deepseek-ai/dsh-client-ui-primitives', () => ({
  IconChevronDownOutline14: () => null,
  IconChevronRightOutline14: () => null,
  IconCloseOutline16: () => null,
  IconCodeOutline16: () => null,
  IconFolderClose16: () => null,
  IconFolderOpen16: () => null,
  IconRefreshOutline16: () => null,
  Tooltip: ({ children }: { children: React.ReactNode }) => children,
}))

import { WorkspacePanelController } from '../src/client/controller.ts'
import {
  abortBranchRequests, WorkspaceFilesOverlay,
} from '../src/client/WorkspaceFiles.tsx'
import type { WorkspaceListing } from '../src/index.ts'

const cwd = '/workspace'
const sessionId = 'session-1'
const labels: Record<string, string> = {
  'action.label': 'Files',
  'panel.title': 'Workspace files',
  'panel.noSession': 'No session',
  'panel.empty': 'Empty',
  'panel.loading': 'Loading',
  'panel.directoryLoading': 'Loading directory',
  'panel.directoryEmpty': 'Empty directory',
  'panel.loadError': 'Unable to load this directory.',
  'panel.refresh': 'Refresh',
  'panel.close': 'Close file tree',
  'panel.showHidden': 'Show hidden',
  'panel.hideHidden': 'Hide hidden',
  'panel.truncated': 'Truncated',
  'panel.retry': 'Retry',
}

function response(listing: WorkspaceListing): Response {
  return {
    ok: true,
    status: 200,
    json: async () => listing,
  } as Response
}

function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => { resolve = done })
  return { promise, resolve }
}

function renderDrawer(controller = new WorkspacePanelController()) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  const sessions = { current: sessionId, byId: { [sessionId]: { cwd } } }
  const props = {
    controller,
    useSessions: (selector: (value: typeof sessions) => unknown) => selector(sessions),
    t: (key: string) => labels[key] ?? key,
  }
  act(() => { root.render(<WorkspaceFilesOverlay {...props as never} />) })
  return { container, controller, root }
}

async function flush(): Promise<void> {
  await act(async () => { await Promise.resolve(); await Promise.resolve() })
}

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
})

afterEach(() => {
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

describe('workspace drawer request state', () => {
  it('aborts every request in a collapsed branch', () => {
    const parent = new AbortController()
    const child = new AbortController()
    const sibling = new AbortController()
    const requests = new Map([
      ['/workspace/folder', parent],
      ['/workspace/folder/nested', child],
      ['/workspace/other', sibling],
    ])
    abortBranchRequests(requests, '/workspace/folder')
    expect(parent.signal.aborted).toBe(true)
    expect(child.signal.aborted).toBe(true)
    expect(sibling.signal.aborted).toBe(false)
    expect([...requests.keys()]).toEqual(['/workspace/other'])

    const posixSibling = new AbortController()
    const posixRequests = new Map([['/workspace/folder\\notes', posixSibling]])
    abortBranchRequests(posixRequests, '/workspace/folder')
    expect(posixSibling.signal.aborted).toBe(false)
    expect(posixRequests.size).toBe(1)
  })

  it('does not reopen a folder after its pending request is collapsed', async () => {
    const child = deferred<Response>()
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const path = new URL(String(input), 'http://localhost').searchParams.get('path')
      if (path === cwd) {
        return response({
          root: cwd,
          path: cwd,
          entries: [{ name: 'folder', path: `${cwd}/folder`, kind: 'directory', hidden: false }],
          truncated: false,
        })
      }
      return child.promise
    })
    const { container, root } = renderDrawer()
    await flush()
    const folder = [...container.querySelectorAll('button')].find(button => button.textContent?.includes('folder'))
    expect(folder).toBeDefined()
    act(() => { folder?.click() })
    expect(fetchMock).toHaveBeenCalledTimes(2)
    act(() => { folder?.click() })
    child.resolve(response({ root: cwd, path: `${cwd}/folder`, entries: [], truncated: false }))
    await flush()
    expect(folder?.getAttribute('aria-expanded')).toBe('false')
    act(() => { root.unmount() })
  })

  it('preserves loaded tree state and transfers focus when collapsed and reopened', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(response({
      root: cwd,
      path: cwd,
      entries: [{ name: 'kept.txt', path: `${cwd}/kept.txt`, kind: 'file', hidden: false }],
      truncated: false,
    }))
    const { container, root } = renderDrawer()
    await flush()
    expect(container.textContent).toContain('kept.txt')

    const close = container.querySelector<HTMLButtonElement>('button[aria-label="Close file tree"]')
    act(() => { close?.click() })
    const handle = container.querySelector<HTMLButtonElement>('button[aria-label="Files"]')
    expect(document.activeElement).toBe(handle)

    act(() => { handle?.click() })
    const reopenedClose = container.querySelector<HTMLButtonElement>('button[aria-label="Close file tree"]')
    expect(document.activeElement).toBe(reopenedClose)
    expect(container.textContent).toContain('kept.txt')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    act(() => { root.unmount() })
  })

  it('shows truncation for an expanded child directory', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const path = new URL(String(input), 'http://localhost').searchParams.get('path')
      return response(path === cwd
        ? {
            root: cwd,
            path: cwd,
            entries: [{ name: 'limited', path: `${cwd}/limited`, kind: 'directory', hidden: false }],
            truncated: false,
          }
        : { root: cwd, path: `${cwd}/limited`, entries: [], truncated: true })
    })
    const { container, root } = renderDrawer()
    await flush()
    const folder = [...container.querySelectorAll('button')].find(button => button.textContent?.includes('limited'))
    act(() => { folder?.click() })
    await flush()
    expect(container.textContent).toContain('Truncated')
    act(() => { root.unmount() })
  })

  it('maps malformed Host payloads to a stable localized error', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ entries: 'invalid' }),
    } as Response)
    const { container, root } = renderDrawer()
    await flush()
    expect(container.textContent).toContain('Unable to load this directory.')
    act(() => { root.unmount() })
  })
})
