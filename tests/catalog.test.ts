import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCatalog, resolveApplicationUrls, loadCatalog } from '../src/catalog.ts';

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
