import { en, zh } from "./locales.js";
import { WorkspacePanelController } from "./controller.js";
import { WorkspaceFilesOverlay } from "./WorkspaceFiles.js";
const NS = 'workspace-files';
export const inject = ['slots', 'locale'];
export function apply(ctx) {
    const controller = new WorkspacePanelController();
    ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'workspace-view: dictionaries');
    ctx.slots.inject('shell.overlay', () => ctx.slots.register({
        name: 'shell.overlay',
        id: 'workspace-files',
        order: 10,
        locale: NS,
        inject: () => ({ controller }),
    }, WorkspaceFilesOverlay));
}
//# sourceMappingURL=index.js.map