window.__ModuleLoader__.load({
	id: "dsh-workspace-view",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		let react = require("react");
		let _deepseek_ai_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");
		let react_jsx_runtime = require("react/jsx-runtime");
		//#region src/client/locales.ts
		const en = {
			"action.label": "Files",
			"panel.title": "Workspace files",
			"panel.noSession": "Open a session to browse its workspace.",
			"panel.empty": "This directory is empty.",
			"panel.loading": "Loading files",
			"panel.directoryLoading": "Loading…",
			"panel.directoryEmpty": "This directory is empty.",
			"panel.loadError": "Unable to load this directory.",
			"panel.refresh": "Refresh",
			"panel.close": "Close file tree",
			"panel.showHidden": "Show hidden files",
			"panel.hideHidden": "Hide hidden files",
			"panel.truncated": "Only the first entries are shown.",
			"panel.retry": "Try again"
		};
		const zh = {
			"action.label": "文件",
			"panel.title": "工作区文件",
			"panel.noSession": "打开一个会话后即可浏览其工作区。",
			"panel.empty": "此目录为空。",
			"panel.loading": "正在加载文件",
			"panel.directoryLoading": "正在加载…",
			"panel.directoryEmpty": "此目录为空。",
			"panel.loadError": "无法加载此目录。",
			"panel.refresh": "刷新",
			"panel.close": "关闭文件树",
			"panel.showHidden": "显示隐藏文件",
			"panel.hideHidden": "隐藏隐藏文件",
			"panel.truncated": "仅显示前一部分条目。",
			"panel.retry": "重试"
		};
		//#endregion
		//#region src/client/controller.ts
		/** Plugin-local observable controlling the right-side file drawer. */
		var WorkspacePanelController = class {
			snapshot = { open: true };
			listeners = /* @__PURE__ */ new Set();
			getSnapshot = () => this.snapshot;
			subscribe = (listener) => {
				this.listeners.add(listener);
				return () => {
					this.listeners.delete(listener);
				};
			};
			setOpen(open) {
				if (this.snapshot.open === open) return;
				this.snapshot = { open };
				for (const listener of this.listeners) listener();
			}
		};
		//#endregion
		//#region \0dsh-workspace-view-css:./WorkspaceFiles.module.css.mjs
		const css = ".sG3EeG_iconButton:focus-visible,.sG3EeG_drawerHandle:focus-visible,.sG3EeG_treeRow:focus-visible,.sG3EeG_error button:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px}.sG3EeG_drawerHandle{z-index:40;pointer-events:auto;border:1px solid var(--dsw-alias-border-inverted);background:var(--dsw-specific-menu);width:36px;height:72px;color:var(--dsw-alias-label-secondary);box-shadow:var(--dsw-shadow-lv2);cursor:pointer;border-right:0;border-radius:12px 0 0 12px;justify-content:center;align-items:center;padding:0;display:inline-flex;position:fixed;top:50%;right:0;transform:translateY(-50%)}.sG3EeG_drawerHandle:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-hover)}.sG3EeG_panel{z-index:40;pointer-events:auto;box-sizing:border-box;border-left:1px solid var(--dsw-alias-border-inverted);background:var(--dsw-specific-menu);width:360px;max-width:88vw;min-height:0;color:var(--dsw-alias-label-primary);--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2);flex-direction:column;display:flex;position:fixed;top:0;bottom:0;right:0;overflow:hidden;box-shadow:-12px 0 32px #0000001f}.sG3EeG_header{border-bottom:1px solid var(--dsw-alias-border-l2);flex:none;justify-content:space-between;align-items:center;gap:12px;min-height:54px;padding:8px 10px 8px 14px;display:flex}.sG3EeG_heading{flex-direction:column;min-width:0;display:flex}.sG3EeG_heading strong{font-size:14px;font-weight:600;line-height:20px}.sG3EeG_heading span{color:var(--dsw-alias-label-tertiary);text-overflow:ellipsis;white-space:nowrap;font-size:11px;line-height:16px;overflow:hidden}.sG3EeG_headerActions{flex:none;align-items:center;gap:2px;display:flex}.sG3EeG_iconButton{width:30px;height:30px;color:var(--dsw-alias-label-secondary);cursor:pointer;background:0 0;border:0;border-radius:8px;justify-content:center;align-items:center;display:inline-flex}.sG3EeG_iconButton:hover,.sG3EeG_iconButton[data-active]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}.sG3EeG_iconButton:disabled{opacity:.4;cursor:default}.sG3EeG_hiddenGlyph{font-family:var(--dsh-font-mono,monospace);font-size:17px;font-weight:700;transform:translateY(-3px)}.sG3EeG_body{scrollbar-gutter:stable;flex:1;min-height:0;padding:8px;overflow:auto}.sG3EeG_tree,.sG3EeG_treeGroup{margin:0;padding:0;list-style:none}.sG3EeG_treeGroup{margin:0}.sG3EeG_treeRow{width:100%;height:30px;padding:0 8px 0 calc(6px + var(--tree-depth) * 16px);color:var(--dsw-alias-label-primary);font:inherit;text-align:left;cursor:default;background:0 0;border:0;border-radius:7px;grid-template-columns:14px 18px minmax(0,1fr);align-items:center;gap:4px;font-size:13px;display:grid}.sG3EeG_treeRow[aria-expanded]{cursor:pointer}.sG3EeG_treeRow:hover{background:var(--dsw-alias-interactive-bg-hover)}.sG3EeG_chevron,.sG3EeG_fileIcon{color:var(--dsw-alias-label-tertiary);justify-content:center;align-items:center;display:inline-flex}.sG3EeG_fileIcon{color:var(--dsw-alias-label-secondary)}.sG3EeG_fileName{text-overflow:ellipsis;white-space:nowrap;min-width:0;overflow:hidden}.sG3EeG_inlineState,.sG3EeG_inlineError{padding:5px 8px 5px calc(44px + var(--tree-depth,0) * 16px);color:var(--dsw-alias-label-tertiary);font-size:12px}.sG3EeG_inlineError{color:var(--dsw-alias-state-error-primary)}.sG3EeG_empty,.sG3EeG_error{min-height:180px;color:var(--dsw-alias-label-tertiary);text-align:center;justify-content:center;align-items:center;padding:24px;font-size:13px;line-height:20px;display:flex}.sG3EeG_error{color:var(--dsw-alias-state-error-primary);flex-direction:column}.sG3EeG_error p{margin:0 0 10px}.sG3EeG_error button{border:1px solid var(--dsw-alias-border-l2);height:30px;color:var(--dsw-alias-label-primary);cursor:pointer;background:0 0;border-radius:8px;padding:0 12px}.sG3EeG_truncated{color:var(--dsw-alias-label-tertiary);margin:8px 10px;font-size:11px;line-height:16px}.sG3EeG_skeleton{flex-direction:column;gap:9px;padding:10px 8px;display:flex}.sG3EeG_skeleton span{background:var(--dsw-alias-interactive-bg-hover);border-radius:5px;width:72%;height:14px;animation:1.3s ease-in-out infinite sG3EeG_pulse;display:block}.sG3EeG_skeleton span:nth-child(2){width:54%;margin-left:16px}.sG3EeG_skeleton span:nth-child(3){width:66%}.sG3EeG_skeleton span:nth-child(4){width:46%;margin-left:16px}@keyframes sG3EeG_pulse{50%{opacity:.45}}@media (width<=640px){.sG3EeG_panel{width:min(360px,88vw)}}@media (prefers-reduced-motion:reduce){.sG3EeG_skeleton span{animation:none}}";
		const tagId = "dsh-workspace-view/WorkspaceFiles.module.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-workspace-view";
			tag.dataset.pluginCss = tagId;
			tag.textContent = css;
			document.head.appendChild(tag);
		}
		var WorkspaceFiles_module_css_default = {
			"body": "sG3EeG_body",
			"chevron": "sG3EeG_chevron",
			"drawerHandle": "sG3EeG_drawerHandle",
			"empty": "sG3EeG_empty",
			"error": "sG3EeG_error",
			"fileIcon": "sG3EeG_fileIcon",
			"fileName": "sG3EeG_fileName",
			"header": "sG3EeG_header",
			"headerActions": "sG3EeG_headerActions",
			"heading": "sG3EeG_heading",
			"hiddenGlyph": "sG3EeG_hiddenGlyph",
			"iconButton": "sG3EeG_iconButton",
			"inlineError": "sG3EeG_inlineError",
			"inlineState": "sG3EeG_inlineState",
			"panel": "sG3EeG_panel",
			"pulse": "sG3EeG_pulse",
			"skeleton": "sG3EeG_skeleton",
			"tree": "sG3EeG_tree",
			"treeGroup": "sG3EeG_treeGroup",
			"treeRow": "sG3EeG_treeRow",
			"truncated": "sG3EeG_truncated"
		};
		//#endregion
		//#region src/client/WorkspaceFiles.tsx
		function basename(path) {
			return path.replace(/[/\\]+$/, "").split(/[/\\]/).pop() ?? path;
		}
		/** Whether candidate is the branch root or one of its descendants. */
		function isPathInBranch(candidate, branch) {
			if (candidate === branch) return true;
			const separator = branch.includes("/") ? "/" : "\\";
			return candidate.startsWith(`${branch}${separator}`);
		}
		/** Abort and forget every pending request owned by one collapsed branch. */
		function abortBranchRequests(requests, branch) {
			for (const [path, request] of requests) {
				if (!isPathInBranch(path, branch)) continue;
				request.abort();
				requests.delete(path);
			}
		}
		function TreeRow({ entry, level, state, showHidden, copy, onToggle }) {
			if (entry.hidden && !showHidden) return null;
			const child = state.get(entry.path);
			const expanded = child !== void 0;
			const isDirectory = entry.kind === "directory";
			const visibleChildren = child?.entries.filter((item) => showHidden || !item.hidden) ?? [];
			const rowStyle = { "--tree-depth": level - 1 };
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", { children: [isDirectory ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
				type: "button",
				"aria-expanded": expanded,
				className: WorkspaceFiles_module_css_default.treeRow,
				style: rowStyle,
				onClick: () => {
					onToggle(entry);
				},
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: WorkspaceFiles_module_css_default.chevron,
						"aria-hidden": true,
						children: expanded ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconChevronDownOutline14, { size: 12 }) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconChevronRightOutline14, { size: 12 })
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: WorkspaceFiles_module_css_default.fileIcon,
						"aria-hidden": true,
						children: expanded ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconFolderOpen16, { size: 16 }) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconFolderClose16, { size: 16 })
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: WorkspaceFiles_module_css_default.fileName,
						children: entry.name
					})
				]
			}) : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: WorkspaceFiles_module_css_default.treeRow,
				style: rowStyle,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: WorkspaceFiles_module_css_default.chevron,
						"aria-hidden": true
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: WorkspaceFiles_module_css_default.fileIcon,
						"aria-hidden": true,
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconCodeOutline16, { size: 16 })
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: WorkspaceFiles_module_css_default.fileName,
						children: entry.name
					})
				]
			}), isDirectory && child !== void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("ul", {
				className: WorkspaceFiles_module_css_default.treeGroup,
				children: [
					child.phase === "loading" && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("li", {
						className: WorkspaceFiles_module_css_default.inlineState,
						children: copy.loading
					}),
					child.phase === "error" && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("li", {
						role: "alert",
						className: WorkspaceFiles_module_css_default.inlineError,
						children: child.error
					}),
					child.phase === "ready" && visibleChildren.map((item) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(TreeRow, {
						entry: item,
						level: level + 1,
						state,
						showHidden,
						copy,
						onToggle
					}, item.path)),
					child.phase === "ready" && visibleChildren.length === 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("li", {
						className: WorkspaceFiles_module_css_default.inlineState,
						children: copy.empty
					}),
					child.phase === "ready" && child.truncated && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("li", {
						className: WorkspaceFiles_module_css_default.inlineState,
						children: copy.truncated
					})
				]
			})] });
		}
		function isRecord(value) {
			return typeof value === "object" && value !== null;
		}
		function isWorkspaceListing(value) {
			if (!isRecord(value) || typeof value.root !== "string" || typeof value.path !== "string" || typeof value.truncated !== "boolean" || !Array.isArray(value.entries)) return false;
			return value.entries.every((entry) => isRecord(entry) && typeof entry.name === "string" && typeof entry.path === "string" && (entry.kind === "directory" || entry.kind === "file") && typeof entry.hidden === "boolean");
		}
		async function fetchLevel(sessionId, path, signal, fallbackError) {
			const query = new URLSearchParams({
				sessionId,
				path
			});
			const response = await fetch(`/api/workspace-view/entries?${query.toString()}`, { signal });
			let value;
			try {
				value = await response.json();
			} catch {
				throw new Error(fallbackError);
			}
			if (!response.ok) throw new Error(isRecord(value) && typeof value.error === "string" ? value.error : fallbackError);
			if (!isWorkspaceListing(value)) throw new Error(fallbackError);
			return value;
		}
		/** Additive frame overlay containing the current Session's lazy file drawer. */
		function WorkspaceFilesOverlay({ controller, useSessions, t }) {
			const panel = (0, react.useSyncExternalStore)(controller.subscribe, controller.getSnapshot);
			const sessionId = useSessions((sessions) => sessions.current);
			const cwd = useSessions((sessions) => sessionId === void 0 ? void 0 : sessions.byId[sessionId]?.cwd);
			const requests = (0, react.useRef)(/* @__PURE__ */ new Map());
			const [levels, setLevels] = (0, react.useState)(/* @__PURE__ */ new Map());
			const [showHidden, setShowHidden] = (0, react.useState)(false);
			const pendingFocus = (0, react.useRef)(void 0);
			const handleRef = (0, react.useRef)(null);
			const closeRef = (0, react.useRef)(null);
			const titleId = (0, react.useId)();
			const load = (0, react.useCallback)((path, reset = false) => {
				if (cwd === void 0 || sessionId === void 0) return;
				if (reset) {
					for (const active of requests.current.values()) active.abort();
					requests.current.clear();
				} else requests.current.get(path)?.abort();
				const request = new AbortController();
				requests.current.set(path, request);
				setLevels((current) => {
					const next = reset ? /* @__PURE__ */ new Map() : new Map(current);
					next.set(path, {
						phase: "loading",
						entries: [],
						truncated: false
					});
					return next;
				});
				fetchLevel(sessionId, path, request.signal, t("panel.loadError")).then((listing) => {
					if (request.signal.aborted || requests.current.get(path) !== request) return;
					setLevels((current) => {
						const next = new Map(current);
						next.set(path, {
							phase: "ready",
							entries: listing.entries,
							truncated: listing.truncated
						});
						return next;
					});
				}, (error) => {
					if (request.signal.aborted || requests.current.get(path) !== request) return;
					setLevels((current) => {
						const next = new Map(current);
						next.set(path, {
							phase: "error",
							entries: [],
							truncated: false,
							error: error instanceof Error ? error.message : String(error)
						});
						return next;
					});
				}).finally(() => {
					if (requests.current.get(path) === request) requests.current.delete(path);
				});
			}, [
				cwd,
				sessionId,
				t
			]);
			(0, react.useEffect)(() => {
				for (const request of requests.current.values()) request.abort();
				requests.current.clear();
				setLevels(/* @__PURE__ */ new Map());
			}, [cwd, sessionId]);
			(0, react.useEffect)(() => {
				if (panel.open && cwd !== void 0 && !levels.has(cwd)) load(cwd, true);
			}, [
				cwd,
				levels,
				load,
				panel.open
			]);
			(0, react.useEffect)(() => () => {
				for (const request of requests.current.values()) request.abort();
			}, []);
			(0, react.useEffect)(() => {
				if (pendingFocus.current === "handle" && !panel.open) {
					handleRef.current?.focus();
					pendingFocus.current = void 0;
				} else if (pendingFocus.current === "close" && panel.open) {
					closeRef.current?.focus();
					pendingFocus.current = void 0;
				}
			}, [panel.open]);
			const collapseDrawer = () => {
				pendingFocus.current = "handle";
				controller.setOpen(false);
			};
			const openDrawer = () => {
				pendingFocus.current = "close";
				controller.setOpen(true);
			};
			if (!panel.open) return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
				label: t("action.label"),
				delayMs: 400,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
					ref: handleRef,
					type: "button",
					className: WorkspaceFiles_module_css_default.drawerHandle,
					"aria-label": t("action.label"),
					"aria-expanded": "false",
					onClick: openDrawer,
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconFolderOpen16, { size: 18 })
				})
			});
			const rootLevel = cwd === void 0 ? void 0 : levels.get(cwd);
			const visibleRootEntries = rootLevel?.entries.filter((entry) => showHidden || !entry.hidden) ?? [];
			const toggle = (entry) => {
				if (!levels.has(entry.path)) {
					load(entry.path);
					return;
				}
				abortBranchRequests(requests.current, entry.path);
				setLevels((current) => {
					const next = new Map(current);
					for (const path of next.keys()) if (isPathInBranch(path, entry.path)) next.delete(path);
					return next;
				});
			};
			const onDrawerKeyDown = (event) => {
				if (event.defaultPrevented || event.key !== "Escape") return;
				event.preventDefault();
				event.stopPropagation();
				collapseDrawer();
			};
			const copy = {
				loading: t("panel.directoryLoading"),
				empty: t("panel.directoryEmpty"),
				truncated: t("panel.truncated")
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: WorkspaceFiles_module_css_default.panel,
				role: "dialog",
				"aria-modal": "false",
				"aria-labelledby": titleId,
				onKeyDown: onDrawerKeyDown,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("header", {
					className: WorkspaceFiles_module_css_default.header,
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: WorkspaceFiles_module_css_default.heading,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", {
							id: titleId,
							children: t("panel.title")
						}), cwd !== void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							title: cwd,
							children: basename(cwd)
						})]
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: WorkspaceFiles_module_css_default.headerActions,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
								label: showHidden ? t("panel.hideHidden") : t("panel.showHidden"),
								delayMs: 500,
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: WorkspaceFiles_module_css_default.iconButton,
									"data-active": showHidden || void 0,
									"aria-label": showHidden ? t("panel.hideHidden") : t("panel.showHidden"),
									onClick: () => {
										setShowHidden((value) => !value);
									},
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: WorkspaceFiles_module_css_default.hiddenGlyph,
										children: "."
									})
								})
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
								label: t("panel.refresh"),
								delayMs: 500,
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: WorkspaceFiles_module_css_default.iconButton,
									"aria-label": t("panel.refresh"),
									disabled: cwd === void 0,
									onClick: () => {
										if (cwd !== void 0) load(cwd, true);
									},
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconRefreshOutline16, { size: 15 })
								})
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
								label: t("panel.close"),
								delayMs: 500,
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									ref: closeRef,
									type: "button",
									className: WorkspaceFiles_module_css_default.iconButton,
									"aria-label": t("panel.close"),
									onClick: collapseDrawer,
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconCloseOutline16, { size: 15 })
								})
							})
						]
					})]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: WorkspaceFiles_module_css_default.body,
					children: [
						cwd === void 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: WorkspaceFiles_module_css_default.empty,
							children: t("panel.noSession")
						}),
						cwd !== void 0 && rootLevel?.phase === "loading" && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: WorkspaceFiles_module_css_default.skeleton,
							"aria-label": t("panel.loading"),
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {})
							]
						}),
						cwd !== void 0 && rootLevel?.phase === "error" && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: WorkspaceFiles_module_css_default.error,
							role: "alert",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", { children: rootLevel.error }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									load(cwd, true);
								},
								children: t("panel.retry")
							})]
						}),
						cwd !== void 0 && rootLevel?.phase === "ready" && visibleRootEntries.length === 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: WorkspaceFiles_module_css_default.empty,
							children: t("panel.empty")
						}),
						cwd !== void 0 && rootLevel?.phase === "ready" && visibleRootEntries.length > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
							className: WorkspaceFiles_module_css_default.tree,
							"aria-label": `${t("panel.title")}: ${basename(cwd)}`,
							children: visibleRootEntries.map((entry) => /* @__PURE__ */ (0, react_jsx_runtime.jsx)(TreeRow, {
								entry,
								level: 1,
								state: levels,
								showHidden,
								copy,
								onToggle: toggle
							}, entry.path))
						}),
						rootLevel?.phase === "ready" && rootLevel.truncated && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
							className: WorkspaceFiles_module_css_default.truncated,
							children: t("panel.truncated")
						})
					]
				})]
			});
		}
		//#endregion
		//#region src/client/index.ts
		const NS = "workspace-files";
		const inject = ["slots", "locale"];
		function apply(ctx) {
			const controller = new WorkspacePanelController();
			ctx.effect(() => ctx.locale.register(NS, {
				zh,
				en
			}), "workspace-view: dictionaries");
			ctx.slots.inject("shell.overlay", () => ctx.slots.register({
				name: "shell.overlay",
				id: "workspace-files",
				order: 10,
				locale: NS,
				inject: () => ({ controller })
			}, WorkspaceFilesOverlay));
		}
		//#endregion
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});

//# sourceMappingURL=client.js.map