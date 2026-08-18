export interface PanelSnapshot {
    open: boolean;
}
/** Plugin-local observable controlling the right-side file drawer. */
export declare class WorkspacePanelController {
    private snapshot;
    private readonly listeners;
    getSnapshot: () => PanelSnapshot;
    subscribe: (listener: () => void) => (() => void);
    setOpen(open: boolean): void;
}
//# sourceMappingURL=controller.d.ts.map