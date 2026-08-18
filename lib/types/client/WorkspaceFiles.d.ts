import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots';
import type { WorkspacePanelController } from './controller.ts';
interface WorkspaceFilesFace {
    controller: WorkspacePanelController;
}
type OverlayProps = PropsRuntime<'shell.overlay'> & InjectFace<WorkspaceFilesFace> & PropsLocale<'workspace-files'>;
/** Additive frame overlay containing the current session's lazy file tree. */
export declare function WorkspaceFilesOverlay({ controller, useSessions, t }: OverlayProps): import("react").JSX.Element;
export {};
//# sourceMappingURL=WorkspaceFiles.d.ts.map