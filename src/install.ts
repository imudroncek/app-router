import { type InstallOptions } from './appTheme.ts';

/** The Web Install API is not yet included in every browser or TypeScript DOM library. */
interface InstallNavigator extends Navigator {
    install?: (options: InstallOptions) => Promise<unknown>;
}

/** Whether the browser exposes the direct installation API. */
export function supportsInstall(): boolean {
    return window.isSecureContext && typeof (navigator as InstallNavigator).install === 'function';
}

/**
 * Request installation of the selected PWA. Call directly from a click so
 * the browser can verify the user's interaction before opening its prompt.
 */
export async function installApplication(options: InstallOptions): Promise<void> {
    const browser = navigator as InstallNavigator;
    if (!browser.install) {
        throw new Error('Direct installation is not supported.');
    }
    await browser.install(options);
}
