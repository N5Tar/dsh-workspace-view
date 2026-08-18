import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots';
import type { WorkspacePanelController } from './controller.ts';
interface WorkspaceFilesFace {
    controller: WorkspacePanelController;
}
type OverlayProps = PropsRuntime<'shell.overlay'> & InjectFace<WorkspaceFilesFace> & PropsLocale<'workspace-files'>;
/** Whether candidate is the branch root or one of its descendants. */
export declare function isPathInBranch(candidate: string, branch: string): boolean;
/** Abort and forget every pending request owned by one collapsed branch. */
export declare function abortBranchRequests(requests: Map<string, AbortController>, branch: string): void;
/** Additive frame overlay containing the current Session's lazy file drawer. */
export declare function WorkspaceFilesOverlay({ controller, useSessions, t }: OverlayProps): import("react").JSX.Element;
export {};
//# sourceMappingURL=WorkspaceFiles.d.ts.map