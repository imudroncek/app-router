import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCatalog, resolveApplicationUrls, loadCatalog } from '../src/catalog.ts';
import { getContrastColor, readHexColor } from '../src/colors.ts';
import { resolveManifestUrl } from '../src/appTheme.ts';

const app = {
    name: 'Astroprisma Companion',
    description: 'Solo RPG companion.',
    path: '/apc/',
    icon: 'assets/icon.svg',
};

test('live mode resolves app and icon paths', () => {
    assert.deepEqual(resolveApplicationUrls(app, false), {
        app: '/apc/', icon: '/apc/assets/icon.svg',
    });
});

test('preview mode prefixes both URLs, leaving live data intact', () => {
    assert.deepEqual(resolveApplicationUrls(app, true), {
        app: '/preview/apc/', icon: '/preview/apc/assets/icon.svg',
    });
    assert.equal(app.path, '/apc/');
});

test('catalogue normalizes trailing slash and accepts an empty list', () => {
    assert.deepEqual(parseCatalog({ apps: [{ ...app, path: '/apc' }] }), [app]);
    assert.deepEqual(parseCatalog({ apps: [] }), []);
});

test('rejects unsafe paths and duplicate records', () => {
    for (const path of ['//example.org/', '/a/../b/', '/preview/apc/', '/apc?x=y', '/apc/%2e%2e/', '/']) {
        assert.throws(() => parseCatalog({ apps: [{ ...app, path }] }));
    }
    for (const icon of ['https://example.org/a.png', '/icon.svg', '../icon.svg', 'a\\b.svg']) {
        assert.throws(() => parseCatalog({ apps: [{ ...app, icon }] }));
    }
    assert.throws(() => parseCatalog({ apps: [app, app] }));
    assert.throws(() => parseCatalog({ apps: [{ name: 'Missing fields' }] }));
    assert.throws(() => parseCatalog(null));
});

test('loads and validates JSON over fetch', async () => {
    const source = 'data:application/json,' + encodeURIComponent(JSON.stringify({ apps: [app] }));
    assert.deepEqual(await loadCatalog(source, new AbortController().signal), [app]);
});

test('catalogue ignores legacy backgroundColor fields', () => {
    assert.deepEqual(parseCatalog({ apps: [{ ...app, backgroundColor: '#123' }] }), [app]);
});

test('theme metadata accepts only solid hex colors', () => {
    for (const color of ['#abc', '#FDBB5B', '#130c1b']) {
        assert.equal(readHexColor(color), color);
    }
    for (const color of [null, 123, '', 'red', '#1234', '#ggg', 'url(https://example.org)']) {
        assert.equal(readHexColor(color), undefined);
    }
});

test('manifest paths stay within the selected build', () => {
    const preview = new URL('https://example.org/preview/apc/');
    assert.equal(resolveManifestUrl(preview, 'manifest.webmanifest')?.href,
        'https://example.org/preview/apc/manifest.webmanifest');
    assert.equal(resolveManifestUrl(preview, '/apc/manifest.webmanifest'), undefined);
    assert.equal(resolveManifestUrl(preview, 'https://other.example/manifest.webmanifest'), undefined);
    assert.equal(resolveManifestUrl(preview, '../manifest.webmanifest'), undefined);
});

test('chooses foreground colors with readable contrast', () => {
    assert.equal(getContrastColor('#fff'), '#000000');
    assert.equal(getContrastColor('#130c1b'), '#ffffff');
    assert.equal(getContrastColor('#FDBB5B'), '#000000');
    assert.equal(getContrastColor('#777'), '#000000');
});
