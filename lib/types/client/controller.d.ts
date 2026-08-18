import type { ElementType } from 'react';
export interface PanelSnapshot {
    open: boolean;
}
/** Tiny plugin-local observable joining the footer trigger and overlay panel. */
export declare class WorkspacePanelController {
    private snapshot;
    private readonly listeners;
    getSnapshot: () => PanelSnapshot;
    subscribe: (listener: () => void) => (() => void);
    setOpen(open: boolean): void;
}
export type IconComponent = ElementType<{
    size?: number;
    className?: string;
}>;
//# sourceMappingURL=controller.d.ts.map