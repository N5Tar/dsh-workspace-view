import type { ElementType } from 'react'

export interface PanelSnapshot {
  open: boolean
}

/** Tiny plugin-local observable joining the footer trigger and overlay panel. */
export class WorkspacePanelController {
  private snapshot: PanelSnapshot = { open: true }
  private readonly listeners = new Set<() => void>()

  getSnapshot = (): PanelSnapshot => this.snapshot
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }
  setOpen(open: boolean): void {
    if (this.snapshot.open === open) return
    this.snapshot = { open }
    for (const listener of this.listeners) listener()
  }
}

export type IconComponent = ElementType<{ size?: number; className?: string }>
