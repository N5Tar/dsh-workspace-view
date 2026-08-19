import {
  useCallback, useEffect, useId, useRef, useState, useSyncExternalStore,
} from 'react'
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent } from 'react'
import {
  IconChevronDownOutline14, IconChevronRightOutline14, IconCloseOutline16,
  IconCodeOutline16, IconFolderClose16, IconFolderOpen16, IconRefreshOutline16, Tooltip,
} from '@deepseek-ai/dsh-client-ui-primitives'
import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type {} from '@deepseek-ai/dsh-client-runtime/client'
import type {} from '@deepseek-ai/dsh-client-ui-layout/client'
import type { WorkspaceEntry, WorkspaceListing } from '../index.ts'
import type { WorkspacePanelController } from './controller.ts'
import type { WorkspaceViewKey } from './locales.ts'
import css from './WorkspaceFiles.module.css'

interface WorkspaceFilesFace { controller: WorkspacePanelController }
type OverlayProps = PropsRuntime<'shell.overlay'> & InjectFace<WorkspaceFilesFace> & PropsLocale<'workspace-files'>

interface LevelState {
  phase: 'loading' | 'ready' | 'error'
  entries: WorkspaceEntry[]
  truncated: boolean
  error?: string
}

interface TreeCopy {
  loading: string
  empty: string
  truncated: string
}

function basename(path: string): string {
  return path.replace(/[/\\]+$/, '').split(/[/\\]/).pop() ?? path
}

/** Whether candidate is the branch root or one of its descendants. */
export function isPathInBranch(candidate: string, branch: string): boolean {
  if (candidate === branch) return true
  const separator = branch.includes('/') ? '/' : '\\'
  return candidate.startsWith(`${branch}${separator}`)
}

/** Abort and forget every pending request owned by one collapsed branch. */
export function abortBranchRequests(requests: Map<string, AbortController>, branch: string): void {
  for (const [path, request] of requests) {
    if (!isPathInBranch(path, branch)) continue
    request.abort()
    requests.delete(path)
  }
}

function TreeRow({
  entry, level, state, showHidden, copy, onToggle,
}: {
  entry: WorkspaceEntry
  level: number
  state: ReadonlyMap<string, LevelState>
  showHidden: boolean
  copy: TreeCopy
  onToggle: (entry: WorkspaceEntry) => void
}) {
  if (entry.hidden && !showHidden) return null
  const child = state.get(entry.path)
  const expanded = child !== undefined
  const isDirectory = entry.kind === 'directory'
  const visibleChildren = child?.entries.filter(item => showHidden || !item.hidden) ?? []
  const rowStyle = { '--tree-depth': level - 1 } as CSSProperties

  return (
    <li>
      {isDirectory
        ? (
            <button
              type="button"
              aria-expanded={expanded}
              className={css.treeRow}
              style={rowStyle}
              onClick={() => { onToggle(entry) }}
            >
              <span className={css.chevron} aria-hidden>
                {expanded ? <IconChevronDownOutline14 size={12} /> : <IconChevronRightOutline14 size={12} />}
              </span>
              <span className={css.fileIcon} aria-hidden>
                {expanded ? <IconFolderOpen16 size={16} /> : <IconFolderClose16 size={16} />}
              </span>
              <span className={css.fileName}>{entry.name}</span>
            </button>
          )
        : (
            <div className={css.treeRow} style={rowStyle}>
              <span className={css.chevron} aria-hidden />
              <span className={css.fileIcon} aria-hidden><IconCodeOutline16 size={16} /></span>
              <span className={css.fileName}>{entry.name}</span>
            </div>
          )}
      {isDirectory && child !== undefined && (
        <ul className={css.treeGroup}>
          {child.phase === 'loading' && <li className={css.inlineState}>{copy.loading}</li>}
          {child.phase === 'error' && <li role="alert" className={css.inlineError}>{child.error}</li>}
          {child.phase === 'ready' && visibleChildren.map(item => (
            <TreeRow
              key={item.path}
              entry={item}
              level={level + 1}
              state={state}
              showHidden={showHidden}
              copy={copy}
              onToggle={onToggle}
            />
          ))}
          {child.phase === 'ready' && visibleChildren.length === 0 && <li className={css.inlineState}>{copy.empty}</li>}
          {child.phase === 'ready' && child.truncated && <li className={css.inlineState}>{copy.truncated}</li>}
        </ul>
      )}
    </li>
  )
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isWorkspaceListing(value: unknown): value is WorkspaceListing {
  if (!isRecord(value) || typeof value.root !== 'string' || typeof value.path !== 'string'
    || typeof value.truncated !== 'boolean' || !Array.isArray(value.entries)) return false
  return value.entries.every(entry => isRecord(entry)
    && typeof entry.name === 'string'
    && typeof entry.path === 'string'
    && (entry.kind === 'directory' || entry.kind === 'file')
    && typeof entry.hidden === 'boolean')
}

async function fetchLevel(
  sessionId: string,
  path: string,
  signal: AbortSignal,
  fallbackError: string,
): Promise<WorkspaceListing> {
  const query = new URLSearchParams({ sessionId, path })
  const response = await fetch(`/api/workspace-view/entries?${query.toString()}`, { signal })
  let value: unknown
  try {
    value = await response.json()
  } catch {
    throw new Error(fallbackError)
  }
  if (!response.ok) {
    throw new Error(isRecord(value) && typeof value.error === 'string' ? value.error : fallbackError)
  }
  if (!isWorkspaceListing(value)) throw new Error(fallbackError)
  return value
}

/** Additive frame overlay containing the current Session's lazy file drawer. */
export function WorkspaceFilesOverlay({ controller, useSessions, t }: OverlayProps) {
  const panel = useSyncExternalStore(controller.subscribe, controller.getSnapshot)
  const sessionId = useSessions(sessions => sessions.current)
  const cwd = useSessions(sessions => sessionId === undefined ? undefined : sessions.byId[sessionId]?.cwd)
  const requests = useRef(new Map<string, AbortController>())
  const [levels, setLevels] = useState<ReadonlyMap<string, LevelState>>(new Map())
  const [showHidden, setShowHidden] = useState(false)
  const pendingFocus = useRef<'handle' | 'close' | undefined>(undefined)
  const handleRef = useRef<HTMLButtonElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const titleId = useId()

  const load = useCallback((path: string, reset = false): void => {
    if (cwd === undefined || sessionId === undefined) return
    if (reset) {
      for (const active of requests.current.values()) active.abort()
      requests.current.clear()
    } else {
      requests.current.get(path)?.abort()
    }
    const request = new AbortController()
    requests.current.set(path, request)
    setLevels(current => {
      const next = reset ? new Map<string, LevelState>() : new Map(current)
      next.set(path, { phase: 'loading', entries: [], truncated: false })
      return next
    })
    void fetchLevel(sessionId, path, request.signal, t('panel.loadError')).then((listing) => {
      if (request.signal.aborted || requests.current.get(path) !== request) return
      setLevels(current => {
        const next = new Map(current)
        next.set(path, { phase: 'ready', entries: listing.entries, truncated: listing.truncated })
        return next
      })
    }, (error: unknown) => {
      if (request.signal.aborted || requests.current.get(path) !== request) return
      setLevels(current => {
        const next = new Map(current)
        next.set(path, {
          phase: 'error', entries: [], truncated: false,
          error: error instanceof Error ? error.message : String(error),
        })
        return next
      })
    }).finally(() => {
      if (requests.current.get(path) === request) requests.current.delete(path)
    })
  }, [cwd, sessionId, t])

  // A Session/workspace change invalidates the complete tree; drawer visibility does not.
  useEffect(() => {
    for (const request of requests.current.values()) request.abort()
    requests.current.clear()
    setLevels(new Map())
  }, [cwd, sessionId])

  // Load only when the drawer is visible and this workspace has no retained root level.
  useEffect(() => {
    if (panel.open && cwd !== undefined && !levels.has(cwd)) load(cwd, true)
  }, [cwd, levels, load, panel.open])

  useEffect(() => () => {
    for (const request of requests.current.values()) request.abort()
  }, [])

  useEffect(() => {
    if (pendingFocus.current === 'handle' && !panel.open) {
      handleRef.current?.focus()
      pendingFocus.current = undefined
    } else if (pendingFocus.current === 'close' && panel.open) {
      closeRef.current?.focus()
      pendingFocus.current = undefined
    }
  }, [panel.open])

  const collapseDrawer = (): void => {
    pendingFocus.current = 'handle'
    controller.setOpen(false)
  }
  const openDrawer = (): void => {
    pendingFocus.current = 'close'
    controller.setOpen(true)
  }

  if (!panel.open) {
    return (
      <Tooltip label={t('action.label')} delayMs={400}>
        <button
          ref={handleRef}
          type="button"
          className={css.drawerHandle}
          aria-label={t('action.label')}
          aria-expanded="false"
          onClick={openDrawer}
        >
          <IconFolderOpen16 size={18} />
        </button>
      </Tooltip>
    )
  }

  const rootLevel = cwd === undefined ? undefined : levels.get(cwd)
  const visibleRootEntries = rootLevel?.entries.filter(entry => showHidden || !entry.hidden) ?? []
  const toggle = (entry: WorkspaceEntry): void => {
    if (!levels.has(entry.path)) {
      load(entry.path)
      return
    }
    abortBranchRequests(requests.current, entry.path)
    setLevels(current => {
      const next = new Map(current)
      for (const path of next.keys()) {
        if (isPathInBranch(path, entry.path)) next.delete(path)
      }
      return next
    })
  }
  const onDrawerKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    if (event.defaultPrevented || event.key !== 'Escape') return
    event.preventDefault()
    event.stopPropagation()
    collapseDrawer()
  }
  const copy: TreeCopy = {
    loading: t('panel.directoryLoading'),
    empty: t('panel.directoryEmpty'),
    truncated: t('panel.truncated'),
  }

  return (
    <div
      className={css.panel}
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      onKeyDown={onDrawerKeyDown}
    >
      <header className={css.header}>
        <div className={css.heading}>
          <strong id={titleId}>{t('panel.title')}</strong>
          {cwd !== undefined && <span title={cwd}>{basename(cwd)}</span>}
        </div>
        <div className={css.headerActions}>
          <Tooltip label={showHidden ? t('panel.hideHidden') : t('panel.showHidden')} delayMs={500}>
            <button
              type="button"
              className={css.iconButton}
              data-active={showHidden || undefined}
              aria-label={showHidden ? t('panel.hideHidden') : t('panel.showHidden')}
              onClick={() => { setShowHidden(value => !value) }}
            >
              <span className={css.hiddenGlyph}>.</span>
            </button>
          </Tooltip>
          <Tooltip label={t('panel.refresh')} delayMs={500}>
            <button
              type="button"
              className={css.iconButton}
              aria-label={t('panel.refresh')}
              disabled={cwd === undefined}
              onClick={() => { if (cwd !== undefined) load(cwd, true) }}
            >
              <IconRefreshOutline16 size={15} />
            </button>
          </Tooltip>
          <Tooltip label={t('panel.close')} delayMs={500}>
            <button ref={closeRef} type="button" className={css.iconButton} aria-label={t('panel.close')} onClick={collapseDrawer}>
              <IconCloseOutline16 size={15} />
            </button>
          </Tooltip>
        </div>
      </header>
      <div className={css.body}>
        {cwd === undefined && <div className={css.empty}>{t('panel.noSession')}</div>}
        {cwd !== undefined && rootLevel?.phase === 'loading' && (
          <div className={css.skeleton} aria-label={t('panel.loading')}>
            <span /><span /><span /><span />
          </div>
        )}
        {cwd !== undefined && rootLevel?.phase === 'error' && (
          <div className={css.error} role="alert">
            <p>{rootLevel.error}</p>
            <button type="button" onClick={() => { load(cwd, true) }}>{t('panel.retry')}</button>
          </div>
        )}
        {cwd !== undefined && rootLevel?.phase === 'ready' && visibleRootEntries.length === 0 && (
          <div className={css.empty}>{t('panel.empty')}</div>
        )}
        {cwd !== undefined && rootLevel?.phase === 'ready' && visibleRootEntries.length > 0 && (
          <ul className={css.tree} aria-label={`${t('panel.title')}: ${basename(cwd)}`}>
            {visibleRootEntries.map(entry => (
              <TreeRow
                key={entry.path}
                entry={entry}
                level={1}
                state={levels}
                showHidden={showHidden}
                copy={copy}
                onToggle={toggle}
              />
            ))}
          </ul>
        )}
        {rootLevel?.phase === 'ready' && rootLevel.truncated && <p className={css.truncated}>{t('panel.truncated')}</p>}
      </div>
    </div>
  )
}
