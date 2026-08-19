import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, } from 'react';
import { IconChevronDownOutline14, IconChevronRightOutline14, IconCloseOutline16, IconCodeOutline16, IconFolderClose16, IconFolderOpen16, IconRefreshOutline16, Tooltip, } from '@deepseek-ai/dsh-client-ui-primitives';
import css from './WorkspaceFiles.module.css';
function basename(path) {
    return path.replace(/[/\\]+$/, '').split(/[/\\]/).pop() ?? path;
}
/** Whether candidate is the branch root or one of its descendants. */
export function isPathInBranch(candidate, branch) {
    if (candidate === branch)
        return true;
    const separator = branch.includes('/') ? '/' : '\\';
    return candidate.startsWith(`${branch}${separator}`);
}
/** Abort and forget every pending request owned by one collapsed branch. */
export function abortBranchRequests(requests, branch) {
    for (const [path, request] of requests) {
        if (!isPathInBranch(path, branch))
            continue;
        request.abort();
        requests.delete(path);
    }
}
function TreeRow({ entry, level, state, showHidden, copy, onToggle, }) {
    if (entry.hidden && !showHidden)
        return null;
    const child = state.get(entry.path);
    const expanded = child !== undefined;
    const isDirectory = entry.kind === 'directory';
    const visibleChildren = child?.entries.filter(item => showHidden || !item.hidden) ?? [];
    const rowStyle = { '--tree-depth': level - 1 };
    return (_jsxs("li", { children: [isDirectory
                ? (_jsxs("button", { type: "button", "aria-expanded": expanded, className: css.treeRow, style: rowStyle, onClick: () => { onToggle(entry); }, children: [_jsx("span", { className: css.chevron, "aria-hidden": true, children: expanded ? _jsx(IconChevronDownOutline14, { size: 12 }) : _jsx(IconChevronRightOutline14, { size: 12 }) }), _jsx("span", { className: css.fileIcon, "aria-hidden": true, children: expanded ? _jsx(IconFolderOpen16, { size: 16 }) : _jsx(IconFolderClose16, { size: 16 }) }), _jsx("span", { className: css.fileName, children: entry.name })] }))
                : (_jsxs("div", { className: css.treeRow, style: rowStyle, children: [_jsx("span", { className: css.chevron, "aria-hidden": true }), _jsx("span", { className: css.fileIcon, "aria-hidden": true, children: _jsx(IconCodeOutline16, { size: 16 }) }), _jsx("span", { className: css.fileName, children: entry.name })] })), isDirectory && child !== undefined && (_jsxs("ul", { className: css.treeGroup, children: [child.phase === 'loading' && _jsx("li", { className: css.inlineState, children: copy.loading }), child.phase === 'error' && _jsx("li", { role: "alert", className: css.inlineError, children: child.error }), child.phase === 'ready' && visibleChildren.map(item => (_jsx(TreeRow, { entry: item, level: level + 1, state: state, showHidden: showHidden, copy: copy, onToggle: onToggle }, item.path))), child.phase === 'ready' && visibleChildren.length === 0 && _jsx("li", { className: css.inlineState, children: copy.empty }), child.phase === 'ready' && child.truncated && _jsx("li", { className: css.inlineState, children: copy.truncated })] }))] }));
}
function isRecord(value) {
    return typeof value === 'object' && value !== null;
}
function isWorkspaceListing(value) {
    if (!isRecord(value) || typeof value.root !== 'string' || typeof value.path !== 'string'
        || typeof value.truncated !== 'boolean' || !Array.isArray(value.entries))
        return false;
    return value.entries.every(entry => isRecord(entry)
        && typeof entry.name === 'string'
        && typeof entry.path === 'string'
        && (entry.kind === 'directory' || entry.kind === 'file')
        && typeof entry.hidden === 'boolean');
}
async function fetchLevel(sessionId, path, signal, fallbackError) {
    const query = new URLSearchParams({ sessionId, path });
    const response = await fetch(`/api/workspace-view/entries?${query.toString()}`, { signal });
    let value;
    try {
        value = await response.json();
    }
    catch {
        throw new Error(fallbackError);
    }
    if (!response.ok) {
        throw new Error(isRecord(value) && typeof value.error === 'string' ? value.error : fallbackError);
    }
    if (!isWorkspaceListing(value))
        throw new Error(fallbackError);
    return value;
}
/** Additive frame overlay containing the current Session's lazy file drawer. */
export function WorkspaceFilesOverlay({ controller, useSessions, t }) {
    const panel = useSyncExternalStore(controller.subscribe, controller.getSnapshot);
    const sessionId = useSessions(sessions => sessions.current);
    const cwd = useSessions(sessions => sessionId === undefined ? undefined : sessions.byId[sessionId]?.cwd);
    const requests = useRef(new Map());
    const [levels, setLevels] = useState(new Map());
    const [showHidden, setShowHidden] = useState(false);
    const pendingFocus = useRef(undefined);
    const handleRef = useRef(null);
    const closeRef = useRef(null);
    const titleId = useId();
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
        void fetchLevel(sessionId, path, request.signal, t('panel.loadError')).then((listing) => {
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
    }, [cwd, sessionId, t]);
    // A Session/workspace change invalidates the complete tree; drawer visibility does not.
    useEffect(() => {
        for (const request of requests.current.values())
            request.abort();
        requests.current.clear();
        setLevels(new Map());
    }, [cwd, sessionId]);
    // Load only when the drawer is visible and this workspace has no retained root level.
    useEffect(() => {
        if (panel.open && cwd !== undefined && !levels.has(cwd))
            load(cwd, true);
    }, [cwd, levels, load, panel.open]);
    useEffect(() => () => {
        for (const request of requests.current.values())
            request.abort();
    }, []);
    useEffect(() => {
        if (pendingFocus.current === 'handle' && !panel.open) {
            handleRef.current?.focus();
            pendingFocus.current = undefined;
        }
        else if (pendingFocus.current === 'close' && panel.open) {
            closeRef.current?.focus();
            pendingFocus.current = undefined;
        }
    }, [panel.open]);
    const collapseDrawer = () => {
        pendingFocus.current = 'handle';
        controller.setOpen(false);
    };
    const openDrawer = () => {
        pendingFocus.current = 'close';
        controller.setOpen(true);
    };
    if (!panel.open) {
        return (_jsx(Tooltip, { label: t('action.label'), delayMs: 400, children: _jsx("button", { ref: handleRef, type: "button", className: css.drawerHandle, "aria-label": t('action.label'), "aria-expanded": "false", onClick: openDrawer, children: _jsx(IconFolderOpen16, { size: 18 }) }) }));
    }
    const rootLevel = cwd === undefined ? undefined : levels.get(cwd);
    const visibleRootEntries = rootLevel?.entries.filter(entry => showHidden || !entry.hidden) ?? [];
    const toggle = (entry) => {
        if (!levels.has(entry.path)) {
            load(entry.path);
            return;
        }
        abortBranchRequests(requests.current, entry.path);
        setLevels(current => {
            const next = new Map(current);
            for (const path of next.keys()) {
                if (isPathInBranch(path, entry.path))
                    next.delete(path);
            }
            return next;
        });
    };
    const onDrawerKeyDown = (event) => {
        if (event.defaultPrevented || event.key !== 'Escape')
            return;
        event.preventDefault();
        event.stopPropagation();
        collapseDrawer();
    };
    const copy = {
        loading: t('panel.directoryLoading'),
        empty: t('panel.directoryEmpty'),
        truncated: t('panel.truncated'),
    };
    return (_jsxs("div", { className: css.panel, role: "dialog", "aria-modal": "false", "aria-labelledby": titleId, onKeyDown: onDrawerKeyDown, children: [_jsxs("header", { className: css.header, children: [_jsxs("div", { className: css.heading, children: [_jsx("strong", { id: titleId, children: t('panel.title') }), cwd !== undefined && _jsx("span", { title: cwd, children: basename(cwd) })] }), _jsxs("div", { className: css.headerActions, children: [_jsx(Tooltip, { label: showHidden ? t('panel.hideHidden') : t('panel.showHidden'), delayMs: 500, children: _jsx("button", { type: "button", className: css.iconButton, "data-active": showHidden || undefined, "aria-label": showHidden ? t('panel.hideHidden') : t('panel.showHidden'), onClick: () => { setShowHidden(value => !value); }, children: _jsx("span", { className: css.hiddenGlyph, children: "." }) }) }), _jsx(Tooltip, { label: t('panel.refresh'), delayMs: 500, children: _jsx("button", { type: "button", className: css.iconButton, "aria-label": t('panel.refresh'), disabled: cwd === undefined, onClick: () => { if (cwd !== undefined)
                                        load(cwd, true); }, children: _jsx(IconRefreshOutline16, { size: 15 }) }) }), _jsx(Tooltip, { label: t('panel.close'), delayMs: 500, children: _jsx("button", { ref: closeRef, type: "button", className: css.iconButton, "aria-label": t('panel.close'), onClick: collapseDrawer, children: _jsx(IconCloseOutline16, { size: 15 }) }) })] })] }), _jsxs("div", { className: css.body, children: [cwd === undefined && _jsx("div", { className: css.empty, children: t('panel.noSession') }), cwd !== undefined && rootLevel?.phase === 'loading' && (_jsxs("div", { className: css.skeleton, "aria-label": t('panel.loading'), children: [_jsx("span", {}), _jsx("span", {}), _jsx("span", {}), _jsx("span", {})] })), cwd !== undefined && rootLevel?.phase === 'error' && (_jsxs("div", { className: css.error, role: "alert", children: [_jsx("p", { children: rootLevel.error }), _jsx("button", { type: "button", onClick: () => { load(cwd, true); }, children: t('panel.retry') })] })), cwd !== undefined && rootLevel?.phase === 'ready' && visibleRootEntries.length === 0 && (_jsx("div", { className: css.empty, children: t('panel.empty') })), cwd !== undefined && rootLevel?.phase === 'ready' && visibleRootEntries.length > 0 && (_jsx("ul", { className: css.tree, "aria-label": `${t('panel.title')}: ${basename(cwd)}`, children: visibleRootEntries.map(entry => (_jsx(TreeRow, { entry: entry, level: 1, state: levels, showHidden: showHidden, copy: copy, onToggle: toggle }, entry.path))) })), rootLevel?.phase === 'ready' && rootLevel.truncated && _jsx("p", { className: css.truncated, children: t('panel.truncated') })] })] }));
}
//# sourceMappingURL=WorkspaceFiles.js.map