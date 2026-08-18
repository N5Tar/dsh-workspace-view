/** Plugin-local observable controlling the right-side file drawer. */
export class WorkspacePanelController {
    snapshot = { open: true };
    listeners = new Set();
    getSnapshot = () => this.snapshot;
    subscribe = (listener) => {
        this.listeners.add(listener);
        return () => { this.listeners.delete(listener); };
    };
    setOpen(open) {
        if (this.snapshot.open === open)
            return;
        this.snapshot = { open };
        for (const listener of this.listeners)
            listener();
    }
}
//# sourceMappingURL=controller.js.map