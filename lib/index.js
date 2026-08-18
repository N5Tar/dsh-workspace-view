import { opendir, realpath } from "node:fs/promises";
import { isAbsolute, relative, resolve } from "node:path";
import { SessionId } from "@deepseek-ai/dsh-session";
import Schema from "@deepseek-ai/schemastery";
//#region lib/types/index.js
/** Host half: a workspace-confined, one-level file listing endpoint. */
const name = "workspace-view";
const inject = ["webServer", "sessions"];
const Config = Schema.object({
	maxEntries: Schema.number().min(1).max(5e3).default(500),
	maxScannedEntries: Schema.number().min(1).max(5e4).default(1e4),
	ignoredNames: Schema.array(Schema.string()).default([".git", "node_modules"])
});
/** Resolve a requested directory and prove that it remains inside root. */
async function resolveWorkspaceDirectory(rootInput, pathInput) {
	const root = await realpath(rootInput);
	const candidate = await realpath(pathInput === void 0 ? root : resolve(pathInput));
	const fromRoot = relative(root, candidate);
	if (fromRoot === ".." || fromRoot.startsWith(`..${process.platform === "win32" ? "\\" : "/"}`) || isAbsolute(fromRoot)) throw new Error("requested path is outside the workspace");
	return {
		root,
		path: candidate
	};
}
/** List one directory level, sorting directories before files. */
async function listWorkspaceDirectory(rootInput, pathInput, config) {
	const { root, path } = await resolveWorkspaceDirectory(rootInput, pathInput);
	const ignored = new Set(config.ignoredNames);
	const rows = [];
	const scanLimit = Math.max(config.maxEntries, config.maxScannedEntries);
	let scanned = 0;
	let scanLimited = false;
	const directory = await opendir(path);
	for await (const entry of directory) {
		scanned += 1;
		if (!ignored.has(entry.name)) rows.push({
			name: entry.name,
			path: resolve(path, entry.name),
			kind: entry.isDirectory() ? "directory" : "file",
			hidden: entry.name.startsWith(".")
		});
		if (scanned >= scanLimit) {
			scanLimited = true;
			break;
		}
	}
	rows.sort((a, b) => {
		if (a.kind !== b.kind) return a.kind === "directory" ? -1 : 1;
		return a.name.localeCompare(b.name, void 0, {
			numeric: true,
			sensitivity: "base"
		});
	});
	return {
		root,
		path,
		entries: rows.slice(0, config.maxEntries),
		truncated: scanLimited || rows.length > config.maxEntries
	};
}
function sendJson(res, status, value) {
	res.statusCode = status;
	res.setHeader("content-type", "application/json; charset=utf-8");
	res.setHeader("cache-control", "no-store");
	res.end(JSON.stringify(value));
}
function apply(ctx, config) {
	ctx.effect(() => ctx.webServer.register({
		kind: "exact",
		path: "/api/workspace-view/entries",
		async handler(req, res) {
			if (req.method !== "GET") {
				res.setHeader("allow", "GET");
				sendJson(res, 405, { error: "method not allowed" });
				return;
			}
			try {
				const url = new URL(req.url ?? "/", "http://localhost");
				const sessionId = url.searchParams.get("sessionId");
				const path = url.searchParams.get("path") ?? void 0;
				if (sessionId === null || sessionId.trim() === "") {
					sendJson(res, 400, { error: "session is required" });
					return;
				}
				const root = ctx.sessions.get(SessionId(sessionId))?.header.cwd;
				if (root === void 0) {
					sendJson(res, 404, { error: "workspace unavailable" });
					return;
				}
				sendJson(res, 200, await listWorkspaceDirectory(root, path, config));
			} catch (error) {
				const outside = error instanceof Error && error.message.includes("outside the workspace");
				sendJson(res, outside ? 403 : 400, { error: outside ? "path is outside the workspace" : "directory unavailable" });
			}
		}
	}), "workspace-view: file listing route");
}
//#endregion
export { Config, apply, inject, listWorkspaceDirectory, name, resolveWorkspaceDirectory };
