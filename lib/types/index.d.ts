import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Context } from '@deepseek-ai/cordis';
import Schema from '@deepseek-ai/schemastery';
export declare const name = "workspace-view";
export declare const inject: string[];
export interface Config {
    maxEntries: number;
    maxScannedEntries: number;
    maxConcurrentScans: number;
    ignoredNames: string[];
}
export declare const Config: Schema<Config>;
export interface WorkspaceEntry {
    name: string;
    path: string;
    kind: 'directory' | 'file';
    hidden: boolean;
}
export interface WorkspaceListing {
    root: string;
    path: string;
    entries: WorkspaceEntry[];
    truncated: boolean;
}
/** Resolve a requested directory and prove that it remains inside root. */
export declare function resolveWorkspaceDirectory(rootInput: string, pathInput?: string): Promise<{
    root: string;
    path: string;
}>;
/** List one directory level, sorting directories before files. */
export declare function listWorkspaceDirectory(rootInput: string, pathInput: string | undefined, config: Config, signal?: AbortSignal): Promise<WorkspaceListing>;
export type SessionWorkspaceResolver = (sessionId: string) => string | undefined;
/** Build the read-only HTTP handler around a Host-owned Session workspace resolver. */
export declare function createWorkspaceEntriesHandler(resolveSessionWorkspace: SessionWorkspaceResolver, config: Config): (req: IncomingMessage, res: ServerResponse) => Promise<void>;
export declare function apply(ctx: Context, config: Config): void;
//# sourceMappingURL=index.d.ts.map