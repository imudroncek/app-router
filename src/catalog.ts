/** One application entry in the remote JSON catalogue. */
export interface Application {
    name: string;
    description: string;
    path: string;
    icon: string;
}

/** The two URLs used by an application card. */
export interface ApplicationUrls {
    app: string;
    icon: string;
}

/**
 * Check that a path contains only ordinary URL path segments.
 * Reject external URLs, parent navigation, queries and fragments.
 * @param path Path without its optional leading or trailing slash.
 */
function isSafePath(path: string): boolean {
    return path.split('/').every(segment =>
        segment !== '.' && segment !== '..' && /^[a-zA-Z0-9._~-]+$/.test(segment)
    );
}

/**
 * Validate the external JSON before displaying its links.
 * @param data Parsed JSON from the catalogue.
 * @throws Error if an entry is missing a field or contains an unsafe path.
 */
export function parseCatalog(data: unknown): Application[] {
    if (typeof data !== 'object' || data === null || !('apps' in data)
        || !Array.isArray(data.apps)) {
        throw new Error('The catalogue must contain an apps array.');
    }

    const paths = new Set<string>();

    return data.apps.map((entry: unknown, index: number) => {
        if (typeof entry !== 'object' || entry === null) {
            throw new Error(`Invalid application at position ${index + 1}.`);
        }
        const { name, description, path, icon } = entry as Record<string, unknown>;
        if (typeof name !== 'string' || !name.trim()
            || typeof description !== 'string'
            || typeof path !== 'string' || !path.startsWith('/')
            || typeof icon !== 'string') {
            throw new Error(`Missing or invalid application fields at position ${index + 1}.`);
        }

        const appPath = path.replace(/^\//, '').replace(/\/$/, '');
        if (!isSafePath(appPath) || appPath.split('/')[0] === 'preview'
            || !isSafePath(icon)) {
            throw new Error(`Invalid application or icon path for "${name}".`);
        }

        const normalizedPath = '/' + appPath + '/';
        if (paths.has(normalizedPath)) {
            throw new Error(`Duplicate application path: ${normalizedPath}`);
        }
        paths.add(normalizedPath);
        return { name: name.trim(), description, path: normalizedPath, icon };
    });
}

/**
 * Resolve root-relative URLs on the current website.
 * The catalogue always stores the live path; preview inserts one prefix.
 * @param app Application from the validated catalogue.
 * @param preview Whether to use the preview environment.
 */
export function resolveApplicationUrls(app: Application, preview: boolean): ApplicationUrls {
    const path = '/' + app.path.replace(/^\/+|\/+$/g, '') + '/';
    const appUrl = (preview ? '/preview' : '') + path;
    return { app: appUrl, icon: appUrl + app.icon };
}

/**
 * Download and validate the catalogue on every page load.
 * @param source Public JSON URL, usually GitHub's raw file URL.
 * @param signal Abort signal used when the page/component is removed.
 */
export async function loadCatalog(source: string, signal: AbortSignal): Promise<Application[]> {
    const response = await fetch(source, { cache: 'no-store', signal });
    if (!response.ok) {
        throw new Error(`Catalogue request failed (HTTP ${response.status}).`);
    }
    return parseCatalog(await response.json());
}
