import { readHexColor } from './colors.ts';

/** Information read from the selected app's HTML and manifest. */
export interface AppMetadata {
    color?: string;
    version?: string;
    install?: InstallOptions;
}

/** Target manifest information required by the Web Install API. */
export interface InstallOptions {
    manifest: string;
    manifestId: string;
}

/** Check that a URL belongs to the selected application directory. */
function isAppUrl(appUrl: URL, url: URL): boolean {
    return url.origin === appUrl.origin && !url.username && !url.password
        && url.pathname.startsWith(appUrl.pathname);
}

/**
 * Resolve a manifest URL relative to the selected application.
 * Keep requests inside that application's directory so preview mode cannot
 * accidentally read the live manifest.
 */
export function resolveManifestUrl(appUrl: URL, href: string): URL | undefined {
    try {
        const url = new URL(href, appUrl);
        if (isAppUrl(appUrl, url)) {
            return url;
        }
    } catch {
        // Ignore an invalid manifest link.
    }

    return undefined;
}

/** Read the numeric semantic version exposed by a deployed build. */
export function readAppVersion(value: unknown): string | undefined {
    if (typeof value !== 'string') {
        return undefined;
    }
    const version = value.trim();
    return /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(version)
        && version.length <= 64 ? version : undefined;
}

/**
 * Prepare installation data, resolving the manifest's start URL and identity.
 * An ID is resolved relative to the start URL's origin, not its directory.
 * Without an explicit ID, the start URL is the app identity.
 */
export function readInstallOptions(appUrl: URL, manifestUrl: URL, data: unknown): InstallOptions | undefined {
    if (!isAppUrl(appUrl, manifestUrl) || typeof data !== 'object' || data === null
        || !('start_url' in data) || typeof data.start_url !== 'string' || !data.start_url.trim()) {
        return undefined;
    }

    try {
        const startUrl = new URL(data.start_url, manifestUrl);
        if (!isAppUrl(appUrl, startUrl)) {
            return undefined;
        }
        // The manifest spec resolves an explicit ID relative to the start URL's origin.
        const id = 'id' in data && typeof data.id === 'string' && data.id.trim()
            ? new URL(data.id, startUrl.origin) : startUrl;
        id.hash = '';
        if (id.origin !== startUrl.origin || id.username || id.password) {
            return undefined;
        }
        // Require an identity specific to this build, not a shared origin-wide
        // ID (for example id "./") that could open the wrong installed app.
        if (!isAppUrl(appUrl, id)) {
            return undefined;
        }
        return { manifest: manifestUrl.href, manifestId: id.href };
    } catch {
        return undefined;
    }
}

/**
 * Read metadata without running application code.
 * The HTML is parsed in a detached template and never inserted into the page.
 * Missing metadata does not prevent navigation.
 */
export async function loadAppMetadata(
    appPath: string, signal: AbortSignal, includeInstall = true,
): Promise<AppMetadata> {
    const metadata: AppMetadata = {};
    try {
        const appUrl = new URL(appPath, window.location.origin);
        const options: RequestInit = {
            signal,
            mode: 'same-origin',
            redirect: 'error',
            cache: 'no-cache',
        };

        const response = await fetch(appUrl, options);
        if (!response.ok) {
            return metadata;
        }

        const template = document.createElement('template');
        template.innerHTML = await response.text();

        for (const meta of template.content.querySelectorAll('meta[name="theme-color" i]')) {
            const color = readHexColor(meta.getAttribute('content'));
            if (color) {
                metadata.color = color;
                break;
            }
        }

        const version = template.content.querySelector('meta[name="app-version" i]')?.getAttribute('content');
        metadata.version = readAppVersion(version);

        // When a browser cannot offer installation, a manifest is needed
        // only if the page did not already provide a usable theme color.
        if (!includeInstall && metadata.color) {
            return metadata;
        }

        const manifestHref = template.content.querySelector('link[rel~="manifest" i]')?.getAttribute('href');
        const manifestUrl = manifestHref && resolveManifestUrl(appUrl, manifestHref);
        if (!manifestUrl || signal.aborted) {
            return metadata;
        }

        const manifestResponse = await fetch(manifestUrl, options);
        if (!manifestResponse.ok) {
            return metadata;
        }

        const manifest: unknown = await manifestResponse.json();
        if (!metadata.color && typeof manifest === 'object' && manifest !== null && 'background_color' in manifest) {
            metadata.color = readHexColor(manifest.background_color);
        }
        if (includeInstall) {
            metadata.install = readInstallOptions(appUrl, manifestUrl, manifest);
        }
    } catch {
        // Unavailable pages, aborted requests and malformed manifests are
        // normal fallback cases. Links, icons and existing metadata remain usable.
    }

    return metadata;
}
