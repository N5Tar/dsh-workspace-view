/** Browser half: a default-open file drawer on the page's right edge. */
import type { ClientContext } from '@deepseek-ai/dsh-client-runtime/client';
import type { WorkspaceViewKey } from './locales.ts';
declare module '@deepseek-ai/dsh-client-ui-slots' {
    interface LocaleNamespaceMap {
        'workspace-files': WorkspaceViewKey;
    }
}
export declare const inject: string[];
export declare function apply(ctx: ClientContext): void;
//# sourceMappingURL=index.d.ts.map