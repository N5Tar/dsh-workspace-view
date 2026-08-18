/** Browser half: a default-open file drawer on the page's right edge. */
import type { ClientContext } from '@deepseek-ai/dsh-client-runtime/client'
import type {} from '@deepseek-ai/dsh-client-ui-layout/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type { WorkspaceViewKey } from './locales.ts'
import { en, zh } from './locales.ts'
import { WorkspacePanelController } from './controller.ts'
import { WorkspaceFilesOverlay } from './WorkspaceFiles.tsx'

const NS = 'workspace-files'

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    'workspace-files': WorkspaceViewKey
  }
}

export const inject = ['slots', 'locale']

export function apply(ctx: ClientContext): void {
  const controller = new WorkspacePanelController()
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'workspace-view: dictionaries')
  ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name: 'shell.overlay',
    id: 'workspace-files',
    order: 10,
    locale: NS,
    inject: () => ({ controller }),
  }, WorkspaceFilesOverlay))
}
