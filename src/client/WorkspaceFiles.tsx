import {
  useCallback, useEffect, useRef, useState, useSyncExternalStore,
} from 'react'
import type { CSSProperties } from 'react'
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

function basename(path: string): string {
  return path.replace(/[/\\]+$/, '').split(/[/\\]/).pop() ?? path
}

function TreeRow({
  entry, level, state, showHidden, onToggle,
}: {
  entry: WorkspaceEntry
  level: number
  state: ReadonlyMap<string, LevelState>
  showHidden: boolean
  onToggle: (entry: WorkspaceEntry) => void
}) {
  const child = state.get(entry.path)
  const expanded = child !== undefined
  if (entry.hidden && !showHidden) return null
  const isDirectory = entry.kind === 'directory'
  return (
    <li role="none">
      <button
        type="button"
        role="treeitem"
        aria-level={level}
        aria-expanded={isDirectory ? expanded : undefined}
        className={css.treeRow}
        style={{ '--tree-depth': level - 1 } as CSSProperties}
        onClick={() => { if (isDirectory) onToggle(entry) }}
      >
        <span className={css.chevron} aria-hidden>
          {isDirectory && (expanded
            ? <IconChevronDownOutline14 size={12} />
            : <IconChevronRightOutline14 size={12} />)}
        </span>
        <span className={css.fileIcon} aria-hidden>
          {isDirectory
            ? expanded ? <IconFolderOpen16 size={16} /> : <IconFolderClose16 size={16} />
            : <IconCodeOutline16 size={16} />}
        </span>
        <span className={css.fileName}>{entry.name}</span>
      </button>
      {isDirectory && child !== undefined && (
        <ul role="group" className={css.treeGroup}>
          {child.phase === 'loading' && <li className={css.inlineState}>Loading…</li>}
          {child.phase === 'error' && <li role="alert" className={css.inlineError}>{child.error}</li>}
          {child.phase === 'ready' && child.entries.map(item => (
            <TreeRow
              key={item.path}
              entry={item}
              level={level + 1}
              state={state}
              showHidden={showHidden}
              onToggle={onToggle}
            />
          ))}
          {child.phase === 'ready' && child.entries.length === 0 && <li className={css.inlineState}>Empty</li>}
        </ul>
      )}
    </li>
  )
}

async function fetchLevel(sessionId: string, path: string, signal: AbortSignal): Promise<WorkspaceListing> {
  const query = new URLSearchParams({ sessionId, path })
  const response = await fetch(`/api/workspace-view/entries?${query.toString()}`, { signal })
  const value = await response.json() as WorkspaceListing | { error?: string }
  if (!response.ok || !('entries' in value)) {
    throw new Error('error' in value && value.error !== undefined ? value.error : `Request failed (${response.status})`)
  }
  return value
}

/** Additive frame overlay containing the current session's lazy file tree. */
export function WorkspaceFilesOverlay({ controller, useSessions, t }: OverlayProps) {
  const panel = useSyncExternalStore(controller.subscribe, controller.getSnapshot)
  const sessionId = useSessions(sessions => sessions.current)
  const cwd = useSessions(sessions => sessionId === undefined ? undefined : sessions.byId[sessionId]?.cwd)
  const rootRef = useRef<HTMLDivElement>(null)
  const requests = useRef(new Map<string, AbortController>())
  const [levels, setLevels] = useState<ReadonlyMap<string, LevelState>>(new Map())
  const [showHidden, setShowHidden] = useState(false)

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
    void fetchLevel(sessionId, path, request.signal).then((listing) => {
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
  }, [cwd, sessionId])

  useEffect(() => {
    for (const request of requests.current.values()) request.abort()
    requests.current.clear()
    setLevels(new Map())
    if (panel.open && cwd !== undefined) load(cwd, true)
  }, [cwd, panel.open, load])

  useEffect(() => () => {
    for (const request of requests.current.values()) request.abort()
  }, [])

  useEffect(() => {
    if (!panel.open) return
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') controller.setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('keydown', onKey) }
  }, [controller, panel.open])

  if (!panel.open) {
    return (
      <Tooltip label={t('action.label')} delayMs={400}>
        <button
          type="button"
          className={css.drawerHandle}
          aria-label={t('action.label')}
          aria-expanded="false"
          onClick={() => { controller.setOpen(true) }}
        >
          <IconFolderOpen16 size={18} />
        </button>
      </Tooltip>
    )
  }
  const rootLevel = cwd === undefined ? undefined : levels.get(cwd)
  const visibleRootEntries = rootLevel?.entries.filter(entry => showHidden || !entry.hidden) ?? []
  const toggle = (entry: WorkspaceEntry): void => {
    if (levels.has(entry.path)) {
      setLevels(current => {
        const next = new Map(current)
        for (const path of next.keys()) {
          if (path === entry.path || path.startsWith(`${entry.path}/`) || path.startsWith(`${entry.path}\\`)) next.delete(path)
        }
        return next
      })
    } else load(entry.path)
  }

  return (
    <div
      ref={rootRef}
      className={css.panel}
      role="dialog"
      aria-modal="false"
      aria-labelledby="workspace-files-title"
    >
      <header className={css.header}>
        <div className={css.heading}>
          <strong id="workspace-files-title">{t('panel.title')}</strong>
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
            <button type="button" className={css.iconButton} aria-label={t('panel.close')} onClick={() => { controller.setOpen(false) }}>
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
          <ul className={css.tree} role="tree" aria-label={`${t('panel.title')}: ${basename(cwd)}`}>
            {visibleRootEntries.map(entry => (
              <TreeRow key={entry.path} entry={entry} level={1} state={levels} showHidden={showHidden} onToggle={toggle} />
            ))}
          </ul>
        )}
        {rootLevel?.phase === 'ready' && rootLevel.truncated && <p className={css.truncated}>{t('panel.truncated')}</p>}
      </div>
    </div>
  )
}
