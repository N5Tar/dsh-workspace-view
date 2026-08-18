import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, } from 'react';
import { IconChevronDownOutline14, IconChevronRightOutline14, IconCloseOutline16, IconCodeOutline16, IconFolderClose16, IconFolderOpen16, IconRefreshOutline16, Tooltip, } from '@deepseek-ai/dsh-client-ui-primitives';
import css from './WorkspaceFiles.module.css';
function basename(path) {
    return path.replace(/[/\\]+$/, '').split(/[/\\]/).pop() ?? path;
}
function TreeRow({ entry, level, state, showHidden, onToggle, }) {
    const child = state.get(entry.path);
    const expanded = child !== undefined;
    if (entry.hidden && !showHidden)
        return null;
    const isDirectory = entry.kind === 'directory';
    return (_jsxs("li", { role: "none", children: [_jsxs("button", { type: "button", role: "treeitem", "aria-level": level, "aria-expanded": isDirectory ? expanded : undefined, className: css.treeRow, style: { '--tree-depth': level - 1 }, onClick: () => { if (isDirectory)
                    onToggle(entry); }, children: [_jsx("span", { className: css.chevron, "aria-hidden": true, children: isDirectory && (expanded
                            ? _jsx(IconChevronDownOutline14, { size: 12 })
                            : _jsx(IconChevronRightOutline14, { size: 12 })) }), _jsx("span", { className: css.fileIcon, "aria-hidden": true, children: isDirectory
                            ? expanded ? _jsx(IconFolderOpen16, { size: 16 }) : _jsx(IconFolderClose16, { size: 16 })
                            : _jsx(IconCodeOutline16, { size: 16 }) }), _jsx("span", { className: css.fileName, children: entry.name })] }), isDirectory && child !== undefined && (_jsxs("ul", { role: "group", className: css.treeGroup, children: [child.phase === 'loading' && _jsx("li", { className: css.inlineState, children: "Loading\u2026" }), child.phase === 'error' && _jsx("li", { role: "alert", className: css.inlineError, children: child.error }), child.phase === 'ready' && child.entries.map(item => (_jsx(TreeRow, { entry: item, level: level + 1, state: state, showHidden: showHidden, onToggle: onToggle }, item.path))), child.phase === 'ready' && child.entries.length === 0 && _jsx("li", { className: css.inlineState, children: "Empty" })] }))] }));
}
async function fetchLevel(sessionId, path, signal) {
    const query = new URLSearchParams({ sessionId, path });
    const response = await fetch(`/api/workspace-view/entries?${query.toString()}`, { signal });
    const value = await response.json();
    if (!response.ok || !('entries' in value)) {
        throw new Error('error' in value && value.error !== undefined ? value.error : `Request failed (${response.status})`);
    }
    return value;
}
/** Additive frame overlay containing the current session's lazy file tree. */
export function WorkspaceFilesOverlay({ controller, useSessions, t }) {
    const panel = useSyncExternalStore(controller.subscribe, controller.getSnapshot);
    const sessionId = useSessions(sessions => sessions.current);
    const cwd = useSessions(sessions => sessionId === undefined ? undefined : sessions.byId[sessionId]?.cwd);
    const rootRef = useRef(null);
    const requests = useRef(new Map());
    const [levels, setLevels] = useState(new Map());
    const [showHidden, setShowHidden] = useState(false);
    const load = useCallback((path, reset = false) => {
        if (cwd === undefined || sessionId === undefined)
            return;
        if (reset) {
            for (const active of requests.current.values())
                active.abort();
            requests.current.clear();
        }
        else {
            requests.current.get(path)?.abort();
        }
        const request = new AbortController();
        requests.current.set(path, request);
        setLevels(current => {
            const next = reset ? new Map() : new Map(current);
            next.set(path, { phase: 'loading', entries: [], truncated: false });
            return next;
        });
        void fetchLevel(sessionId, path, request.signal).then((listing) => {
            if (request.signal.aborted || requests.current.get(path) !== request)
                return;
            setLevels(current => {
                const next = new Map(current);
                next.set(path, { phase: 'ready', entries: listing.entries, truncated: listing.truncated });
                return next;
            });
        }, (error) => {
            if (request.signal.aborted || requests.current.get(path) !== request)
                return;
            setLevels(current => {
                const next = new Map(current);
                next.set(path, {
                    phase: 'error', entries: [], truncated: false,
                    error: error instanceof Error ? error.message : String(error),
                });
                return next;
            });
        }).finally(() => {
            if (requests.current.get(path) === request)
                requests.current.delete(path);
        });
    }, [cwd, sessionId]);
    useEffect(() => {
        for (const request of requests.current.values())
            request.abort();
        requests.current.clear();
        setLevels(new Map());
        if (panel.open && cwd !== undefined)
            load(cwd, true);
    }, [cwd, panel.open, load]);
    useEffect(() => () => {
        for (const request of requests.current.values())
            request.abort();
    }, []);
    useEffect(() => {
        if (!panel.open)
            return;
        const onKey = (event) => {
            if (event.key === 'Escape')
                controller.setOpen(false);
        };
        document.addEventListener('keydown', onKey);
        return () => { document.removeEventListener('keydown', onKey); };
    }, [controller, panel.open]);
    if (!panel.open) {
        return (_jsx(Tooltip, { label: t('action.label'), delayMs: 400, children: _jsx("button", { type: "button", className: css.drawerHandle, "aria-label": t('action.label'), "aria-expanded": "false", onClick: () => { controller.setOpen(true); }, children: _jsx(IconFolderOpen16, { size: 18 }) }) }));
    }
    const rootLevel = cwd === undefined ? undefined : levels.get(cwd);
    const visibleRootEntries = rootLevel?.entries.filter(entry => showHidden || !entry.hidden) ?? [];
    const toggle = (entry) => {
        if (levels.has(entry.path)) {
            setLevels(current => {
                const next = new Map(current);
                for (const path of next.keys()) {
                    if (path === entry.path || path.startsWith(`${entry.path}/`) || path.startsWith(`${entry.path}\\`))
                        next.delete(path);
                }
                return next;
            });
        }
        else
            load(entry.path);
    };
    return (_jsxs("div", { ref: rootRef, className: css.panel, role: "dialog", "aria-modal": "false", "aria-labelledby": "workspace-files-title", children: [_jsxs("header", { className: css.header, children: [_jsxs("div", { className: css.heading, children: [_jsx("strong", { id: "workspace-files-title", children: t('panel.title') }), cwd !== undefined && _jsx("span", { title: cwd, children: basename(cwd) })] }), _jsxs("div", { className: css.headerActions, children: [_jsx(Tooltip, { label: showHidden ? t('panel.hideHidden') : t('panel.showHidden'), delayMs: 500, children: _jsx("button", { type: "button", className: css.iconButton, "data-active": showHidden || undefined, "aria-label": showHidden ? t('panel.hideHidden') : t('panel.showHidden'), onClick: () => { setShowHidden(value => !value); }, children: _jsx("span", { className: css.hiddenGlyph, children: "." }) }) }), _jsx(Tooltip, { label: t('panel.refresh'), delayMs: 500, children: _jsx("button", { type: "button", className: css.iconButton, "aria-label": t('panel.refresh'), disabled: cwd === undefined, onClick: () => { if (cwd !== undefined)
                                        load(cwd, true); }, children: _jsx(IconRefreshOutline16, { size: 15 }) }) }), _jsx(Tooltip, { label: t('panel.close'), delayMs: 500, children: _jsx("button", { type: "button", className: css.iconButton, "aria-label": t('panel.close'), onClick: () => { controller.setOpen(false); }, children: _jsx(IconCloseOutline16, { size: 15 }) }) })] })] }), _jsxs("div", { className: css.body, children: [cwd === undefined && _jsx("div", { className: css.empty, children: t('panel.noSession') }), cwd !== undefined && rootLevel?.phase === 'loading' && (_jsxs("div", { className: css.skeleton, "aria-label": t('panel.loading'), children: [_jsx("span", {}), _jsx("span", {}), _jsx("span", {}), _jsx("span", {})] })), cwd !== undefined && rootLevel?.phase === 'error' && (_jsxs("div", { className: css.error, role: "alert", children: [_jsx("p", { children: rootLevel.error }), _jsx("button", { type: "button", onClick: () => { load(cwd, true); }, children: t('panel.retry') })] })), cwd !== undefined && rootLevel?.phase === 'ready' && visibleRootEntries.length === 0 && (_jsx("div", { className: css.empty, children: t('panel.empty') })), cwd !== undefined && rootLevel?.phase === 'ready' && visibleRootEntries.length > 0 && (_jsx("ul", { className: css.tree, role: "tree", "aria-label": `${t('panel.title')}: ${basename(cwd)}`, children: visibleRootEntries.map(entry => (_jsx(TreeRow, { entry: entry, level: 1, state: levels, showHidden: showHidden, onToggle: toggle }, entry.path))) })), rootLevel?.phase === 'ready' && rootLevel.truncated && _jsx("p", { className: css.truncated, children: t('panel.truncated') })] })] }));
}
//# sourceMappingURL=WorkspaceFiles.js.map