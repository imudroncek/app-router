import { readHexColor } from './colors.ts';

/**
 * Resolve a manifest URL relative to the selected application.
 * Keep requests on the same origin and inside that application's directory,
 * so preview mode cannot accidentally read the live manifest.
 */
export function resolveManifestUrl(appUrl: URL, href: string): URL | undefined {
    try {
        const url = new URL(href, appUrl);
        if (url.origin === appUrl.origin && url.pathname.startsWith(appUrl.pathname)) {
            return url;
        }
    } catch {
        // Ignore an invalid manifest link.
    }

    return undefined;
}

/**
 * Read the static theme color from an application's HTML or its PWA manifest.
 * The HTML is parsed in a detached template; its scripts are never executed
 * and its contents are never inserted into the launcher.
 * @param appPath The live or preview application URL.
 * @param signal Abort when the card's URL changes or the card is removed.
 * @returns A validated color, or undefined to keep the default hover color.
 */
export async function loadAppColor(appPath: string, signal: AbortSignal): Promise<string | undefined> {
    try {
        const appUrl = new URL(appPath, window.location.origin);
        const options: RequestInit = {
            signal,
            mode: 'same-origin',
            redirect: 'error',
        };

        const response = await fetch(appUrl, options);
        if (!response.ok) {
            return undefined;
        }

        // Template contents are inert, including scripts and external resources.
        const template = document.createElement('template');
        template.innerHTML = await response.text();

        for (const meta of template.content.querySelectorAll('meta[name="theme-color" i]')) {
            const color = readHexColor(meta.getAttribute('content'));
            if (color) {
                return color;
            }
        }

        const manifestHref = template.content.querySelector('link[rel~="manifest" i]')?.getAttribute('href');
        const manifestUrl = manifestHref && resolveManifestUrl(appUrl, manifestHref);
        if (!manifestUrl || signal.aborted) {
            return undefined;
        }

        const manifestResponse = await fetch(manifestUrl, options);
        if (!manifestResponse.ok) {
            return undefined;
        }

        const manifest: unknown = await manifestResponse.json();
        if (typeof manifest === 'object' && manifest !== null && 'background_color' in manifest) {
            return readHexColor(manifest.background_color);
        }
    } catch {
        // Unavailable pages, aborted requests and malformed manifests are
        // normal fallback cases. Links and icons remain usable.
    }

    return undefined;
}
