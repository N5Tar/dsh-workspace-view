import type { Context } from '@deepseek-ai/cordis';
import Schema from '@deepseek-ai/schemastery';
export declare const name = "workspace-view";
export declare const inject: string[];
export interface Config {
    maxEntries: number;
    maxScannedEntries: number;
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
export declare function listWorkspaceDirectory(rootInput: string, pathInput: string | undefined, config: Config): Promise<WorkspaceListing>;
export declare function apply(ctx: Context, config: Config): void;
//# sourceMappingURL=index.d.ts.map